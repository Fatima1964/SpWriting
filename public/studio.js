import {root,dialog,state,categories,art,esc,bi,labels,paragraphs,api,getWork,reload,modal,close,flash,errorForm,clearSpeech,read,route,header,footer,signIn,studentFeedback} from './shared.js';
import {teacherPage,teacherClick,teacherSubmit,downloadsPage,downloadButton} from './teacher.js';

const pad=n=>String(n).padStart(2,'0');
const title=id=>state.catalog.find(d=>d.id===id)?.title||'';
const action=(a,t,cl='btn line')=>`<button type="button" class="${cl}" data-a="${a}">${t}</button>`;
const link=(hash,t,cl='btn primary')=>`<a class="${cl}" href="#${hash}">${t}</a>`;
const status=w=>w?`<span class="status">${bi(w.status==='complete'?'check':'flag',14)} ${esc(labels(w.status))}</span>`:'';
const bandClass=id=>'band'+Math.floor((id-1)/3);
let lesson, independent, screen, phase, stepIndex, steps=[], sample;
let notes=new Map(), writingQueue=Promise.resolve(), timer;
let picks={},tickets={},quizPicks={};
const reviewer=()=>state.user?.role==='teacher'||(!state.user&&state.auth.owner);
const noteKey=(id,stage,index)=>[state.user?.id||'sample',id,stage,index].join('/');
const dataKey=id=>(state.user?.id||'sample')+'/'+id;
function record(id,stage,index){
  const key=noteKey(id,stage,index);
  if(!notes.has(key)){
    let content=''; if(!state.user){try{content=sessionStorage.getItem('ps/'+key)||''}catch{}}
    notes.set(key,{id,stage,index,content,version:0,dirty:false,owner:state.user?.id});
  }
  return notes.get(key);
}
function showSave(t){const el=document.querySelector('[data-save-state]');if(el)el.textContent=t}
async function persist(){
  clearTimeout(timer);
  const batch=async()=>{
    for(const n of notes.values()){
      if(!n.dirty||n.owner!==state.user?.id)continue;
      const content=n.content;
      if(state.user?.role==='student'){
        const reply=await api('note',{lesson:n.id,phase:n.stage,step:n.index,version:n.version,content});
        n.version=reply.version;
      }else if(!state.user){try{sessionStorage.setItem('ps/'+noteKey(n.id,n.stage,n.index),content)}catch{}}
      if(n.content===content)n.dirty=false;
    }
    if(![...notes.values()].some(n=>n.dirty))showSave(state.user?.role==='student'?'Saved to your notebook':'Saved for this preview');
  };
  const next=writingQueue.then(batch);writingQueue=next.catch(()=>{});return next;
}
function updateNote(value){
  const n=record(lesson.id,phase,stepIndex);n.content=value;n.dirty=true;
  const count=document.querySelector('[data-count]');if(count)count.textContent=words(value);
  showSave('Saving…');clearTimeout(timer);timer=setTimeout(()=>persist().catch(e=>{showSave('Save failed');flash(e.message)}),650);
}
function words(s){const n=s.trim()?s.trim().split(/\s+/).length:0;return n+' '+(n===1?'word':'words')}
window.addEventListener('beforeunload',e=>{if([...notes.values()].some(n=>n.dirty)&&state.user){e.preventDefault();e.returnValue=''}});
function cards(){
 const filtered=state.catalog.filter(d=>(state.category==='All missions'||state.category===d.band)&&[d.title,d.genre,d.goal].join(' ').toLowerCase().includes(state.search.toLowerCase()));
 return filtered.length?filtered.map(d=>`<a class="mission-card ${bandClass(d.id)}" href="#lesson/${d.id}/1"><div class="card-art"><img src="${art(d.id)}" width="438" height="290" loading="lazy" alt=""><span class="number">Mission ${pad(d.id)}</span></div><div class="card-body"><span class="band"><i></i>${esc(d.band)}</span><h3>${esc(d.title)}</h3><p>${esc(d.goal)}</p><div class="card-foot"><span>${bi('edit',15)} ${esc(d.genre)}</span><span>${getWork(d.id)?bi('flag',17):bi(d.id===1||state.user||reviewer()?'book':'lock',16)}</span></div></div></a>`).join(''):`<div class="empty"><h3>No matching missions</h3><p>Try a different title or level.</p>${action('reset','Show all missions')}</div>`;
}
function processHelp(){
 modal('The six-step writing process',`<div class="process-info">${steps.map((s,i)=>`<div><span class="step-num">${i+1}</span><section><h3>${s.name}</h3><p>${s.teach}</p></section></div>`).join('')}</div>`,true);
}
function filters(){return categories.map(c=>`<button class="filter ${state.category===c?'selected':''}" data-filter="${esc(c)}" aria-pressed="${state.category===c}">${esc(c)}</button>`).join('')}
function home(libraryOnly=false){
 screen='home';
 const hero=`<section class="hero"><div class="hero-copy"><div class="eyeline"><i></i> Grade 6 · ESL writing workshop</div><h1>Write your next<br><em>paragraph.</em></h1><p>Turn one idea into a finished paragraph. Work through 12 writing missions, one step at a time.</p><div class="hero-actions">${link('lesson/1/1',bi('edit',18)+' Start Mission 1')}${action('process','See the six steps','btn hero-secondary')}</div></div><div class="hero-art"><img src="/art/hero.webp" width="1120" height="680" alt="A pencil resting on an open writing notebook beside a leafy sprig."></div></section>`;
 root.innerHTML=header()+`<main id="main" class="wrap home">${libraryOnly?'':hero}<section class="catalog" aria-labelledby="catalog-title"><div class="catalog-head"><div><h2 id="catalog-title">Mission library</h2><p>Start with familiar topics. Build toward writing on your own.</p></div><label class="search">${bi('search',18)}<input id="search" type="search" placeholder="Search missions" aria-label="Search missions" value="${esc(state.search)}"></label></div><div class="filters" id="filters" aria-label="Filter by level">${filters()}</div><div class="grid" id="cards">${cards()}</div></section></main>`+footer();
}
function pathFor(index){return (phase==='independent'?'write':'lesson')+'/'+lesson.id+'/'+(index+1)}
function trail(){return `<a class="backlink" href="#library">${bi('back',15)} Mission library</a>`}
function sidebar(names){
 return `<aside class="sidebar"><div class="eyeline"><i></i> ${phase==='independent'?'Independent writing':'Lesson guide'}</div><ol>${names.map((n,i)=>`<li><a href="#${pathFor(i)}" ${stepIndex===i?'aria-current="step"':''}><span>${i<6?i+1:bi(['list','ticket','light'][i-6],15)}</span>${esc(n)}</a></li>`).join('')}</ol></aside>`;
}
function noteEditor(s,editable){
 const n=record(lesson.id,phase,stepIndex);
 const prev=stepIndex>0?record(lesson.id,phase,stepIndex-1).content:'';
 return `<div class="notebook"><div class="field-title"><label for="notetext">${phase==='independent'?'Your independent work':'Your writing notebook'}</label><small data-count>${words(n.content)}</small></div><p>${esc(s.task)}</p>${prev?`<details class="passage-ref"><summary>See your ${steps[stepIndex-1].name.toLowerCase()} notes</summary>${paragraphs(prev)}</details>`:''}${prev&&stepIndex>=3&&editable&&!n.content?action('copy-prior','Use my previous version','text-btn'):''}<textarea id="notetext" maxlength="3000" rows="5" ${editable?'':'readonly'} placeholder="Write here…">${esc(n.content)}</textarea><small data-save-state>${editable?(state.user?.role==='student'?'Your notes save as you type.':'Your preview notes stay in this browser tab.'):'Read-only copy'}</small></div>`;
}
function options(q,name,value){return `<div class="choices" role="group" aria-label="${esc(q.q)}">${q.options.map((o,i)=>`<button type="button" aria-pressed="${value===i}" class="choice ${value===i?'picked':''}" data-choice="${name}" data-value="${i}"><span>${String.fromCharCode(65+i)}</span>${esc(o)}</button>`).join('')}</div>`}
function practice(){
 const key=dataKey(lesson.id);let selected=picks[key]||getWork(lesson.id)?.practice||[];
 return `<div class="eyeline"><i></i> Guided practice</div><h2>Try it yourself</h2><p>Choose one answer for each question. Read the feedback before you continue.</p>${lesson.practice.map((q,i)=>`<section class="question"><small>Question ${i+1} of 2</small><h3>${esc(q.q)}</h3>${options(q,'p'+i,selected[i])}${selected[i]!=null?`<p class="answer-note" role="status">${selected[i]===q.correct?'Correct. ':'Try again. '}${esc(q.hint)}</p>`:`<details><summary>Show a hint</summary><p>${esc(q.hint)}</p></details>`}</section>`).join('')}`;
}
function ticket(){
 const w=getWork(lesson.id), key=dataKey(lesson.id), available=!w||w.status==='revise';
 return `<div class="eyeline"><i></i> Teacher checkpoint</div><h2>Exit ticket</h2><p>${esc(lesson.exit)}</p>${w?status(w)+studentFeedback(w):''}<label for="ticket">Your response</label><textarea rows="5" id="ticket" maxlength="3000" ${!available?'readonly':''}>${esc(tickets[key]??w?.answer??'')}</textarea>${state.user?.role==='student'&&available?action('send-exit','Send exit ticket','btn primary'):!state.user?action('student','Sign in to send your work','btn primary'):''}<p class="fine">Your teacher reviews the exit ticket before releasing your independent writing task.</p>`;
}
function quiz(){
 const q=lesson.quiz,v=quizPicks[dataKey(lesson.id)];
 return `<div class="eyeline"><i></i> Quick quiz</div><h2>Check what you learned</h2><h3>${esc(q.q)}</h3>${options(q,'quiz',v)}${v!=null?`<p class="answer-note">${v===q.correct?'Correct. ':'Try again. '}${esc(q.hint)}</p>`:''}<p class="fine">This quiz is for practice. Your teacher assesses your writing.</p>`;
}
function workspace(){
 screen='workspace';const id=lesson.id,w=getWork(id),ind=phase==='independent',names=steps.map(s=>s.name).concat(ind?[]:['Guided practice','Exit ticket','Quick quiz']);
 const editable=!ind||(!w?false:['released','retry'].includes(w.status));
 const s=steps[stepIndex], data=s&&lesson[s.key];
 let content;
 if(s){
  const example=Array.isArray(data)?data.join(' · '):data;
  const modelTitle=['A writer’s ideas','A writer’s plan','First draft','A revision choice','An editing example','Published model'][stepIndex];
  content=`<div class="eyeline"><i></i> Writing step ${stepIndex+1} of 6</div><h2>${s.name}</h2><p class="lesson-intro">${esc(s.teach)}</p>
  ${ind?`<div class="example-box"><h3>Your assignment</h3><p>${esc(independent.task)}</p>${paragraphs(independent.passage)}</div>`:`<div class="example-box"><div class="model-label">${bi('book',17)} ${modelTitle}</div>${paragraphs(example)}</div>`}
  ${!ind&&stepIndex===0&&id===1?'<div class="example-box paragraph-tip"><h3>What is a paragraph?</h3><p>A paragraph is a group of sentences about one main idea. Your topic sentence introduces the idea. Supporting sentences add details or examples. The closing sentence brings the idea to an end.</p></div>':''}
  ${!ind&&stepIndex===0?`<p class="your-task"><strong>Your topic</strong> ${esc(lesson.prompt)}</p>`:''}
  ${ind&&w?.status==='retry'?studentFeedback(w):''}
  ${!ind&&lesson.source?`<details class="passage-ref" ${stepIndex===0?'open':''}><summary>Source notes</summary>${paragraphs(lesson.source)}</details>`:''}
  ${!ind?`<details class="language"><summary>Language support</summary><p>${esc(lesson.frame)}</p><div class="words">${lesson.bank.map(x=>`<span>${esc(x)}</span>`).join('')}</div></details>`:''}
  ${state.user?.role!=='teacher'&&(!ind||!reviewer())?noteEditor(s,editable):''}
  ${ind&&stepIndex===5&&editable?action('submit-writing','Send final paragraph','btn primary'):''}`;
 }else content=stepIndex===6?practice():stepIndex===7?ticket():quiz();
 root.innerHTML=header(ind?'missions':'library')+`<main id="main" class="wrap inner">${trail()}<div class="lesson-title"><div><div class="eyeline"><i></i> Mission ${pad(id)} · ${esc(lesson.band)}</div><h1>${esc(lesson.title)}</h1><p>${esc(lesson.goal)}</p></div>${reviewer()?`<div class="hero-actions">${link((ind?'lesson/':'write/')+id+'/1',ind?'View guided lesson':'Preview independent task','btn line small')}${state.user?.role==='teacher'?downloadButton(id):''}</div>`:''}</div><div class="lesson-layout">${sidebar(names)}<article class="lesson-panel"><div class="read-tools">${action('read',bi('volume',17)+' Read aloud','text-btn')}</div><div id="read-content">${content}</div><div class="lesson-nav">${stepIndex>0?link(pathFor(stepIndex-1),'Back','btn line'):'<span></span>'}${stepIndex<names.length-1?link(pathFor(stepIndex+1),'Continue','btn primary'):link('missions','My writing','btn line')}</div></article></div></main>`+footer();
}
async function openWorkspace(id,n,ind,view){
 if(!state.catalog.some(c=>c.id===id))throw Error('This mission does not exist.');
 if(!state.user&&!reviewer()&&(id!==1||ind)){home(true);signIn('student',location.hash.slice(1));return}
 const d=(id===1&&!state.user)?sample:await api({action:'lesson',id});
 const assignment=ind?await api({action:'mission',id}):null;
 const saved=state.user?.role==='student'?await api({action:'notebook',id}):[];
 if(view!==state.view)return;
 for(const row of saved){const r=record(id,row.phase,row.step);if(!r.dirty){r.content=row.content;r.version=row.version}}
 lesson=d;independent=assignment;phase=ind?'independent':'guided';stepIndex=Math.max(0,Math.min(ind?5:8,n-1));workspace();
}
function portfolio(){
 screen='portfolio';
 const w=state.work;
 root.innerHTML=header('missions')+`<main id="main" class="wrap inner"><div class="eyeline"><i></i> Student workspace</div><div class="section-head"><div><h1>My writing</h1><p>Find your submitted work, teacher feedback, and released assignments.</p></div>${state.user?.role==='student'?action('refresh',bi('refresh',16)+' Refresh'):''}</div>${state.user?.role==='student'?(w.length?w.map(row=>`<article class="portfolio-item"><div>${status(row)}<h3>Mission ${pad(row.lesson)} · ${esc(title(row.lesson))}</h3><details><summary>Your submitted writing</summary><h4>Exit ticket</h4>${paragraphs(row.answer)}${row.mission_answer?'<h4>Independent paragraph</h4>'+paragraphs(row.mission_answer):''}</details>${studentFeedback(row)}</div><div class="portfolio-action">${['released','retry','submitted','complete'].includes(row.status)?link('write/'+row.lesson+'/1',['released','retry'].includes(row.status)?'Open independent task':'View paragraph'):link('lesson/'+row.lesson+'/8',row.status==='revise'?'Revise exit ticket':'View exit ticket','btn line')}</div></article>`).join(''):`<div class="empty">${bi('edit',32)}<h3>Your first paragraph starts with one idea</h3><p>Open Mission 1 and send your exit ticket. Your teacher’s feedback will appear here.</p>${link('lesson/1/1','Start Mission 1')}</div>`):state.user?`<div class="empty"><h3>Class writing</h3><p>Review student writing in your teacher workspace.</p>${link('teacher','Open teacher space')}</div>`:`<div class="empty">${bi('book',32)}<h3>Sign in to see your writing</h3><p>Use the account your teacher gave you.</p>${action('student','Student sign in','btn primary')}</div>`}</main>`+footer();
}
async function render(){
 const view=++state.view;clearSpeech();close();
 try{
   await persist();if(view!==state.view)return;
   const [p,id,n]=location.hash.slice(1).split('/');
   if(p==='main'){document.querySelector('main')?.focus();return}
   if(p==='lesson'||p==='write'){await openWorkspace(Number(id),Number(n)||1,p==='write',view)}
   else if(p==='teacher'){
     if(state.user?.role!=='teacher'){home(true);signIn('teacher',location.hash.slice(1))}
     else if(id==='downloads'){downloadsPage()}else{await teacherPage()}
   }else if(p==='missions'){if(state.user?.role==='student') await reload();if(view===state.view)portfolio()}
   else home(p==='library');
   if(view===state.view){document.title=(p==='lesson'||p==='write'?title(Number(id))+' · ':'')+'Paragraph Studio';window.scrollTo(0,0)}
 }catch(e){if(view!==state.view)return;root.innerHTML=header()+`<main class="wrap inner"><h1>Open your writing workspace</h1><p role="alert">${esc(e.message)}</p>${link('library','Return to missions')}</main>`+footer()}
}
document.addEventListener('input',e=>{
 if(e.target.id==='search'){state.search=e.target.value;document.querySelector('#cards').innerHTML=cards()}
 if(e.target.id==='notetext')updateNote(e.target.value);
 if(e.target.id==='ticket')tickets[dataKey(lesson.id)]=e.target.value;
});
document.addEventListener('click',async e=>{
 const filter=e.target.closest('[data-filter]');if(filter){state.category=filter.dataset.filter;document.querySelector('#filters').innerHTML=filters();document.querySelector('#cards').innerHTML=cards();return}
 const choice=e.target.closest('[data-choice]');
 if(choice){const key=dataKey(lesson.id),name=choice.dataset.choice,v=+choice.dataset.value;
   if(name==='quiz'){quizPicks[key]=v}else{picks[key]??=[...(getWork(lesson.id)?.practice||[])];picks[key][+name[1]]=v}
   workspace();document.querySelector('[data-choice="'+name+'"][data-value="'+v+'"]')?.focus();return}
 const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a;
 try{
   if(a.startsWith('t-')){await teacherClick(a,el);return}
   if(a==='reset'){state.search='';state.category='All missions';home(true)}
   if(a==='close')close();
   if(a==='process')processHelp();
   if(a==='teacher'||a==='student')signIn(a,a==='teacher'?'teacher':location.hash.slice(1));
   if(a==='account')modal('Your account',`<p>${esc(state.user.name)} · ${esc(state.user.role)}</p>${action('signout','Sign out','btn primary')}`);
   if(a==='signout'){await persist();await api('signout',{});notes.clear();picks={};tickets={};quizPicks={};await reload();close();route('home')}
   if(a==='refresh'){await reload();portfolio();flash('Writing updated.')}
   if(a==='read'){const node=document.querySelector('#read-content');read(node?.innerText+' '+(document.querySelector('#notetext')?.value||''))}
   if(a==='copy-prior'){const input=document.querySelector('#notetext');if(input&&!input.value){input.value=record(lesson.id,phase,stepIndex-1).content;updateNote(input.value);el.remove();input.focus()}}
   if(a==='send-exit'){
      const key=dataKey(lesson.id),w=getWork(lesson.id),selected=picks[key]||w?.practice||[];
      if(![0,1].every(i=>Number.isInteger(selected[i]))){flash('Answer both guided practice questions first.');route('lesson/'+lesson.id+'/7');return}
      const answer=document.querySelector('#ticket').value.trim();if(!answer){flash('Write your exit ticket first.');return}
      el.disabled=true;await api('exit',{lesson:lesson.id,answer,practice:selected,version:w?.version||0});await reload();flash('Exit ticket sent for review.');route('lesson/'+lesson.id+'/9');
   }
   if(a==='submit-writing'){
     await persist();for(let i=0;i<6;i++)if(!record(lesson.id,'independent',i).content.trim()){flash('Finish the '+steps[i].name.toLowerCase()+' step first.');route('write/'+lesson.id+'/'+(i+1));return}
     el.disabled=true;await api('submitMission',{lesson:lesson.id,answer:record(lesson.id,'independent',5).content,version:getWork(lesson.id).version});await reload();flash('Final paragraph sent for review.');route('missions');
   }
 }catch(err){el.disabled=false;errorForm(err)}
});
document.addEventListener('submit',async e=>{
 const form=e.target;if(!form.dataset.f)return;e.preventDefault();const submit=form.querySelector('button[type="submit"],button:not([type])');if(submit)submit.disabled=true;
 const data=Object.fromEntries(new FormData(form));
 try{
   if(form.dataset.f==='signin'){await persist();await api(form.dataset.setup==='true'?'setup':'login',{...data,role:form.dataset.role});await reload();close();route(form.dataset.return||(state.user.role==='teacher'?'teacher':'library'))}
   else await teacherSubmit(form,data);
 }catch(err){errorForm(err,form)}finally{if(submit)submit.disabled=false}
});
async function start(){
 const res=await fetch('/course.json');if(!res.ok)throw Error('The mission library is unavailable.');
 const course=await res.json();state.catalog=course.catalog;steps=course.steps;sample=course.sample;
 try{await reload()}catch{state.auth={classroomReady:false}}
 window.addEventListener('hashchange',render);await render();
}
start().catch(err=>{root.textContent=err.message});

