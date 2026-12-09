import {icon} from './icons.js';
export {icon};
const root=document.querySelector('#studio'), dialog=document.querySelector('#overlay');
const state={catalog:[],user:null,auth:{},work:[],category:'All missions',search:'',slide:0,limit:8,attempts:{},busy:false,view:0};
const categories=['All missions','Getting started','Building detail','Making connections','Independent voice'];
const catStyle=x=>['all','story','strategy','voice','info'][categories.indexOf(x)]||'all';
const art=id=>`/art/${String(id).padStart(2,'0')}.webp`;
const esc=x=>String(x??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const bi=(n,s)=>icon(n,s);
const badge=c=>`<span class="badge ${catStyle(c)}">${esc(c)}</span>`;
const statusNames={pending:'Awaiting review',revise:'Revise exit ticket',released:'Mission ready',submitted:'Mission in review',retry:'Revise mission',complete:'Mission complete'};
const labels=(s)=>statusNames[s]||'Mission locked';
const visual=v=> v ? `<div class="table-wrap"><table><thead><tr>${v.headers.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${v.rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:'';
const paragraphs=t=>String(t||'').split(/\n{1,}/).filter(Boolean).map(x=>`<p>${esc(x)}</p>`).join('');
async function api(action, data) {
 const url=data?'/api/studio':'/api/studio?'+new URLSearchParams(typeof action==='string'?{action}:action);
 const opts=data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,action})}:{};
 const response=await fetch(url,{...opts,credentials:'same-origin',cache:'no-store'});
 let result;try{result=await response.json()}catch{throw new Error('The classroom service is unavailable. Refresh and try again.')}
 if(!response.ok) throw new Error(result.error||'Please try again.');
 return result;
}
const getWork=id=>state.work.find(w=>w.lesson===id);
async function reload(){state.auth=await api('session');state.user=state.auth.user;state.work=state.user?.role==='student'?await api('mine'):[];}
function modal(title,body,wide=false){
 clearSpeech();
 dialog.className=wide?'wide':'';
 dialog.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2><button class="icon" data-a="close" aria-label="Close">${bi('x')}</button></div>${body}`;
 if(!dialog.open)dialog.showModal(); dialog.scrollTop=0;
}
function close(){if(dialog.open)dialog.close();}
function flash(t){const el=document.querySelector('#toast');el.textContent=t;el.classList.add('shown');clearTimeout(flash.timer);flash.timer=setTimeout(()=>el.classList.remove('shown'),3500);}
function errorForm(e,form=dialog){const n=form?.querySelector('.form-error');if(n){n.textContent=e.message;n.focus()}else{flash(e.message)}}
function clearSpeech(){window.speechSynthesis?.cancel()}
function read(t){if(!('speechSynthesis' in window)){flash('Read-aloud is unavailable in this browser.');return}if(window.speechSynthesis.speaking){clearSpeech();return}const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.88;window.speechSynthesis.speak(u);}
function route(hash){if(location.hash===`#${hash}`)window.dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=hash;}
function header(active='library'){
 return `<header class="site-head"><div class="head-inner"><a class="brand" href="#home"><img src="/mark.svg" width="42" height="42" alt="">Paragraph <b>Studio</b></a><nav aria-label="Main navigation"><a href="#library" class="${active==='library'?'active':''}">${bi('book',17)} Mission library</a><a href="#missions" class="${active==='missions'?'active':''}">${bi('flag',17)} My writing</a></nav><div class="head-actions">${state.user?`<button class="btn quiet" data-a="account">${bi('user',17)} ${esc(state.user.name)}</button>${state.user.role==='teacher'?'<a class="btn primary small" href="#teacher">Teacher space</a>':''}`:`<button class="btn quiet" data-a="teacher">${bi('cap',18)} Teacher sign in</button><button class="btn primary small" data-a="student">Student sign in</button>`}</div></div></header>`;
}
const footer=()=>`<footer class="wrap"><a class="footbrand" href="#home"><img src="/mark.svg" width="27" height="27" alt="">Paragraph Studio</a><span>Grade 6 English writing</span><a href="#library">Mission library</a></footer>`;
function signIn(role,returnTo=''){
 if(state.auth.classroomReady===false){
  modal('Classroom setup',role==='teacher'?'<p>Connect a classroom database and set the teacher setup code in the Netlify project to enable accounts. The first lesson is ready to preview.</p>':'<p>Your teacher is setting up classroom sign-in. Explore the first writing lesson while you wait.</p>');  return;
 }
 const teacher=role==='teacher',setup=teacher&&state.auth.initialized===false;
 const setupEnabled=state.auth.setup;
 if(setup&&!setupEnabled){modal('Teacher setup',`<p>Add a private <strong>TEACHER_SETUP_CODE</strong> in your Netlify project’s environment variables. Use at least 12 characters. Deploy the site, then open Teacher sign in.</p><button class="btn primary" data-a="close">Close</button>`);return}
 const title=setup?'Set up teacher account':teacher?'Teacher sign in':'Student sign in';
 modal(title,`<div class="signin-intro"><span class="role-icon">${bi(teacher?'cap':'book',24)}</span><p>${setup?'Choose the sign-in details for your teacher workspace.':teacher?'Open your class roster, assessments, and feedback.':'Use the username and passcode your teacher gave you.'}</p></div><form data-f="signin" data-role="${role}" data-setup="${setup}" data-return="${esc(returnTo)}">
 ${setup?`<label>Your display name<input name="name" maxlength="60" required autocomplete="name"></label>${state.auth.owner?'':`<label>Private setup code<input name="setupCode" type="password" required autocomplete="off"></label>`}`:''}
 <label>Username<input name="username" required autocomplete="username" maxlength="32" autocapitalize="none" spellcheck="false"></label>
 <label>Passcode<input name="passcode" type="password" required autocomplete="${setup?'new-password':'current-password'}" ${setup?'minlength="10"':''} maxlength="100"></label>
 ${setup?'<small>Use at least 10 characters for your teacher passcode.</small>':''}<p class="form-error" role="alert" tabindex="-1"></p><button class="btn primary full">${setup?'Create teacher account':'Sign in'}</button></form>`);
}
function checklist(items,checks=[]){return `<div class="saved-checks">${items.map((x,i)=>`<div><span>${esc(x)}</span><strong>${esc(checks[i]||'')}</strong></div>`).join('')}</div>`;}
function studentFeedback(w) {
 const items=[
  { title:'Exit ticket feedback', text:w.feedback, criteria:w.exitCriteria, marks:w.checks },
  { title:'Mission feedback', text:w.mission_feedback, criteria:w.missionCriteria, marks:w.mission_checks }
 ];
 return items.filter(item=>item.text).map(item=>`<section class="note"><strong>${bi('cap',16)} ${item.title}</strong>${paragraphs(item.text)}${item.criteria?.length?`<details class="passage-ref"><summary>View assessment checklist</summary>${checklist(item.criteria,item.marks)}</details>`:''}</section>`).join('');
}

export {root,dialog,state,categories,catStyle,art,esc,bi,badge,labels,visual,paragraphs,api,getWork,reload,modal,close,flash,errorForm,clearSpeech,read,route,header,footer,signIn,checklist,studentFeedback};

