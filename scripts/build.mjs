import { cp, mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import lessons from '../server/lessons.json' with {type:'json'};
import steps from '../server/steps.json' with {type:'json'};
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
process.chdir(root);
const publicLesson = ({missionTask, missionPassage, lookFor, exitCriteria, ...shown}) => shown;
const catalog = lessons.map(({id,title,band,goal,genre}) => ({id,title,band,goal,genre}));
await rm('build-web',{recursive:true,force:true});
await cp('public','build-web',{recursive:true});
await writeFile('build-web/course.json',JSON.stringify({catalog,steps,sample:publicLesson(lessons[0])}));
if(existsSync('.openai/hosting.json')) {
  const files={};
  const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml'};
  async function collect(dir) {
    for(const f of await readdir(dir,{withFileTypes:true})) {
      const p=path.join(dir,f.name);
      if(f.isDirectory()){await collect(p);continue}
      files['/'+path.relative('build-web',p)]=[types[path.extname(p)],(await readFile(p)).toString('base64')];
    }
  }
  await collect('build-web');
  const decks={};
  for(const l of lessons) decks[l.id]=(await readFile('server/decks/'+l.id+'.pptx')).toString('base64');
  const owner=JSON.parse(await readFile('.openai/owner.json','utf8'));
  const code=(await readFile('server/classroom.mjs','utf8')).replace(/^import lessons[^\n]+\n/,'');
  const worker=await readFile('scripts/worker-template.txt','utf8');
  await mkdir('dist/server',{recursive:true});
  await mkdir('dist/.openai',{recursive:true});
  await writeFile('dist/server/index.js','const lessons='+JSON.stringify(lessons)+';\nconst files='+JSON.stringify(files)+';\nconst decks='+JSON.stringify(decks)+';\nconst ownerDigest='+JSON.stringify(owner.emailDigest)+';\n'+code+'\n'+worker);
  await cp('.openai/hosting.json','dist/.openai/hosting.json');
}
console.log('Built '+catalog.length+' lessons and the public preview.');

