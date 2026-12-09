import lessons from './lessons.json' with { type: 'json' };

const encoder = new TextEncoder();
const random = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), x => x.toString(16).padStart(2, '0')).join('');
const hex = (buffer) => Array.from(new Uint8Array(buffer), x => x.toString(16).padStart(2, '0')).join('');
async function digest(value) { return hex(await crypto.subtle.digest('SHA-256', encoder.encode(value))); }
async function passwordHash(passcode, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(passcode), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100000 }, key, 256));
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
class Problem extends Error { constructor(status, message) { super(message); this.status = status; } }
function need(ok, status, msg) { if (!ok) throw new Problem(status, msg); }
function string(x, min, max, msg) {
  need(typeof x === 'string' && x.trim().length >= min && x.trim().length <= max, 400, msg);
  return x.trim();
}
function username(x) {
  const v = string(x, 3, 32, 'Use a username with 3 to 32 characters.').toLowerCase();
  need(/^[a-z0-9._-]+$/.test(v), 400, 'Use letters, numbers, dots, hyphens or underscores in the username.');
  return v;
}
function pass(x, teacher) { return string(x, teacher ? 10 : 6, 100, teacher ? 'Use a teacher passcode with 10 to 100 characters.' : 'Use a student passcode with 6 to 100 characters.'); }
const statuses = ['Met', 'Developing', 'Needs support'];
function assessment(v) { need(Array.isArray(v) && v.length === 3 && v.every(x => statuses.includes(x)), 400, 'Assess all three checklist items.'); return JSON.stringify(v); }
function safeAccount(x) { return x && { id: x.id, username: x.username, name: x.name, role: x.role }; }
const sessionLife = 8 * 60 * 60;
const cookie = (value, age) => 'paragraph_studio=' + value + '; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=' + age;
function reply(data, setCookie) {
  const headers = { 'Cache-Control': 'no-store, private', 'X-Content-Type-Options': 'nosniff' };
  if (setCookie) headers['Set-Cookie'] = setCookie;
  return Response.json(data, { headers });
}
function deck(id) { const d = lessons.find(x => x.id === Number(id)); need(d, 404, 'Lesson not found.'); return d; }
function normalLesson(d) {
  const { missionPassage, missionTask, missionVisual, lookFor, exitCriteria, ...student } = d;
  return student;
}
function record(x) { return { ...x, practice: JSON.parse(x.practice), checks: JSON.parse(x.checks), mission_checks: JSON.parse(x.mission_checks) }; }
async function newSession(q, account) {
  const token = random(32);
  await q('INSERT INTO sessions (token,account_id,revision,expires) VALUES (?,?,?,?)', [await digest(token),account.id,account.revision, Date.now() + sessionLife * 1000]);
  await q('DELETE FROM sessions WHERE expires < ?', [Date.now()]);
  return reply({user:safeAccount(account)}, cookie(token, sessionLife));
}
async function limit(q, key, max) {
  const now = Date.now(), bucket = await digest(key), window = 10*60*1000;
  const [a] = await q('INSERT INTO attempts(bucket,count,expires) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=CASE WHEN attempts.expires <= ? THEN 1 ELSE attempts.count+1 END, expires=CASE WHEN attempts.expires <= ? THEN excluded.expires ELSE attempts.expires END RETURNING count', [bucket,now+window,now,now]);
  need(Number(a.count) <= max, 429, 'Too many sign-in attempts. Try again in ten minutes.');
  await q('DELETE FROM attempts WHERE expires < ?', [now]);
}
export async function handle(req, q, settings = {}) {
  try {
    const url = new URL(req.url);
    const token = (req.headers.get('cookie') || '').match(/(?:^|;\s*)paragraph_studio=([a-f0-9]{64})(?:;|$)/)?.[1];
    const [user] = token ? await q('SELECT a.* FROM sessions s JOIN accounts a ON a.id=s.account_id AND a.revision=s.revision WHERE s.token=? AND s.expires>?', [await digest(token), Date.now()]) : [];
    const isTeacher = user?.role === 'teacher';
    const teacher = () => need(isTeacher, 403, 'Sign in as the teacher to continue.');
    const learner = () => need(user?.role === 'student', 403, 'Sign in as a student to continue.');
    const oneWork = async (id, student=user?.id) => (await q('SELECT * FROM work WHERE student=? AND lesson=?', [student,id]))[0];
    if (req.method === 'GET') {
      const action = url.searchParams.get('action') || 'session';
      if (action === 'session') {
        const initialized = !!(await q('SELECT id FROM accounts WHERE id=?', ['teacher']))[0];
        return reply({ user: safeAccount(user) || null, initialized, owner: !!settings.owner, setup: !!settings.owner || (settings.setupCode?.length >= 12) });
      }
      if (action === 'download') {
        teacher();
        const lesson = deck(url.searchParams.get('id'));
        const bytes = await settings.download(lesson.id);
        return new Response(bytes, { headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'Content-Disposition': 'attachment; filename="Paragraph-Studio-' + String(lesson.id).padStart(2,'0') + '.pptx"',
          'Cache-Control': 'private, no-store'
        }});
      }
      if (action === 'notebook') {
        learner();
        const lesson = deck(url.searchParams.get('id'));
        return reply(await q('SELECT phase,step,content,version FROM notebook WHERE student=? AND lesson=?',[user.id,lesson.id]));
      }
      if (action === 'exportLesson') {
        teacher();
        const d = deck(url.searchParams.get('id'));
        return reply({ ...normalLesson(d), exitCriteria: d.exitCriteria });
      }
      if (action === 'lesson') {
        const d = deck(url.searchParams.get('id'));
        need(user || settings.owner || d.id === 1, 401, 'Sign in to open this lesson.');
        return reply(normalLesson(d));
      }
      if (action === 'mine') {
        learner();
        const entries = await q('SELECT * FROM work WHERE student=? ORDER BY updated DESC', [user.id]);
        return reply(entries.map(row => {
          const result = record(row), skill = deck(row.lesson);
          result.exitCriteria = result.feedback ? skill.exitCriteria : [];
          result.missionCriteria = result.mission_feedback ? skill.lookFor : [];
          return result;
        }));
      }
      if (action === 'roster') {
        teacher();
        const users = await q("SELECT id,username,name,role FROM accounts WHERE role='student' ORDER BY name,username");
        const work = await q('SELECT * FROM work ORDER BY updated DESC');
        return reply({ users, work:work.map(record) });
      }
      if (action === 'mission' || action === 'criteria') {
        const d = deck(url.searchParams.get('id'));
        if (action === 'criteria') { teacher(); return reply({exit:d.exitCriteria,mission:d.lookFor}); }
        if (!isTeacher && (user || !settings.owner)) {
          learner(); const entry = await oneWork(d.id);
          need(entry && ['released','submitted','retry','complete'].includes(entry.status), 403, 'Your teacher needs to review your exit ticket before this mission opens.');
        }
        return reply({passage:d.missionPassage, task:d.missionTask, visual:d.missionVisual || null});
      }
      throw new Problem(404,'Page not found.');
    }
    need(req.method === 'POST', 405, 'Use the classroom form.');
    const origin = req.headers.get('origin');
    need(!origin || origin === url.origin, 403, 'Open the form on the studio website.');
    need(req.headers.get('content-type')?.includes('application/json'), 415, 'Use the classroom form.');
    const raw = await req.text(); need(raw.length < 16000, 413, 'This answer is too long.');
    const b = JSON.parse(raw), action = b.action;
    if (action === 'signout') {
      if (token) await q('DELETE FROM sessions WHERE token=?',[await digest(token)]);
      return reply({ok:true}, cookie('', 0));
    }
    if (action === 'setup' || action === 'login') {
      const u = username(b.username);
      await limit(q, 'ip:' + settings.client, 100);
      await limit(q, action + ':' + u + ':' + settings.client, 12);
      if (action === 'setup') {
        need(settings.owner || (settings.setupCode?.length >= 12 && same(String(b.setupCode || ''),settings.setupCode)), 403, 'Check your teacher setup code.');
        const salt = random(16), hash = await passwordHash(pass(b.passcode,true),salt);
        const rows = await q("INSERT INTO accounts(id,username,name,role,salt,hash) VALUES ('teacher',?,?,'teacher',?,?) ON CONFLICT DO NOTHING RETURNING *", [u,string(b.name,1,60,'Enter your display name.'),salt,hash]);
        need(rows.length,409,'The teacher account is already set up. Sign in instead.');
        return newSession(q, rows[0]);
      }
      const [a] = await q('SELECT * FROM accounts WHERE username=?',[u]);
      const h = await passwordHash(string(b.passcode,1,100,'Enter your passcode.'), a?.salt || '87bb6fb396d5c8a900');
      need(a && same(h, a.hash) && a.role === b.role, 401, 'Check your username, passcode, and sign-in role.');
      return newSession(q,a);
    }
    if (action === 'saveAccount') {
      teacher();
      const id = b.id || crypto.randomUUID();
      const [old] = b.id ? await q('SELECT * FROM accounts WHERE id=?',[id]) : [];
      need(!b.id || old,404,'Account not found.');
      const u = username(b.username), name = string(b.name,1,60,'Enter the display name.');
      const existing = (await q('SELECT id FROM accounts WHERE username=?',[u]))[0];
      need(!existing || existing.id === id,409,'This username is already in use.');
      const salt = b.passcode || !old ? random(16) : old.salt;
      const hash = b.passcode || !old ? await passwordHash(pass(b.passcode,old?.role==='teacher'),salt) : old.hash;
      if (old) {
        const changed = await q('UPDATE accounts SET username=?,name=?,salt=?,hash=?,revision=revision+? WHERE id=? AND revision=? RETURNING *',[u,name,salt,hash, b.passcode || u !== old.username ? 1 : 0,id,old.revision]);
        need(changed.length,409,'This account changed. Refresh the roster and try again.');
        if (old.id === user.id) return newSession(q,changed[0]);
      } else {
        const rows=await q("INSERT INTO accounts(id,username,name,role,salt,hash) VALUES (?,?,?,'student',?,?) ON CONFLICT DO NOTHING RETURNING id",[id,u,name,salt,hash]);
        need(rows.length,409,'This username is already in use.');
      }
      return reply({ok:true});
    }
    const d = deck(b.lesson), now = Date.now();
    if (action === 'note') {
      learner();
      const step = b.step, phase = b.phase;
      need(['guided','independent'].includes(phase) && Number.isInteger(step) && step >= 0 && step <= 5,400,'Choose a writing step.');
      need(typeof b.content === 'string' && b.content.length <= 3000,400,'Keep each note within 3,000 characters.');
      if (phase === 'independent') {
        const entry = await oneWork(d.id);
        need(entry && ['released','retry'].includes(entry.status),403,'Your independent paragraph is closed for editing.');
      }
      const args=[user.id,d.id,phase,step,b.content];
      const row = Number(b.version) === 0
        ? await q('INSERT INTO notebook(student,lesson,phase,step,content) VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING version',args)
        : await q('UPDATE notebook SET content=?,version=version+1 WHERE student=? AND lesson=? AND phase=? AND step=? AND version=? RETURNING version',[b.content,...args.slice(0,4),Number(b.version)]);
      need(row.length,409,'This note changed on another device. Copy your text, refresh, then try again.');
      return reply(row[0]);
    }
    let result;
    if (action === 'exit') {
      learner();
      const answer = string(b.answer,1,3000,'Write an answer before sending.');
      const picks=b.practice;
      need(Array.isArray(picks) && picks.length===2 && picks.every(n => Number.isInteger(n) && n>=0 && n<3), 400,'Complete both practice questions first.');
      result = await q("INSERT INTO work(student,lesson,status,answer,practice,updated) VALUES (?,?,'pending',?,?,?) ON CONFLICT(student,lesson) DO UPDATE SET answer=excluded.answer,practice=excluded.practice,status='pending',updated=excluded.updated,version=work.version+1 WHERE work.status='revise' AND work.version=? RETURNING version",[user.id,d.id,answer,JSON.stringify(picks),now,Number(b.version)||0]);
    } else if (action === 'submitMission') {
      learner();
      const notes = await q("SELECT step,content FROM notebook WHERE student=? AND lesson=? AND phase='independent'",[user.id,d.id]);
      need(notes.length===6 && notes.every(n=>n.content.trim()),400,'Write something in each of your six steps before sending your final paragraph.');
      const final = notes.find(n => n.step === 5).content.trim();
      need(final === String(b.answer || '').trim(),409,'Your final version changed. Refresh your notebook before sending.');
      result = await q("UPDATE work SET mission_answer=?,status='submitted',version=version+1,updated=? WHERE student=? AND lesson=? AND status IN ('released','retry') AND version=? RETURNING version",[string(b.answer,1,3000,'Write a mission answer.'),now,user.id,d.id,Number(b.version)]);
    } else if (action === 'review') {
      teacher();
      const phase = b.phase, progress = b.decision === 'accept';
      need(['exit','mission'].includes(phase) && ['accept','revise'].includes(b.decision),400,'Choose a review decision.');
      const checks=assessment(b.checks), feedback=string(b.feedback,1,2000,'Write feedback before saving the assessment.');
      const fields = phase==='exit' ? 'checks=?,feedback=?' : 'mission_checks=?,mission_feedback=?';
      const next = phase==='exit' ? (progress?'released':'revise') : (progress?'complete':'retry');
      result = await q('UPDATE work SET ' + fields + ',status=?,version=version+1,updated=? WHERE student=? AND lesson=? AND status=? AND version=? RETURNING version',[checks,feedback,next,now,String(b.student),d.id,phase==='exit'?'pending':'submitted', Number(b.version)]);
    } else throw new Problem(404,'Unknown classroom action.');
    need(result.length,409,'This work has changed. Refresh to see its current status.');
    return reply({ok:true});
  } catch (e) {
    const status = e instanceof Problem ? e.status : e instanceof SyntaxError ? 400 : 500;
    if (status===500) console.error('Classroom request failed', e.name, e.code || '');
    return Response.json({error:status===500?'The classroom service is unavailable. Please try again.':e instanceof SyntaxError?'Invalid form data.':e.message},{status,headers:{'Cache-Control':'no-store'}});
  }
}

