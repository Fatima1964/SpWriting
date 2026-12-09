import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { handle } from '../server/classroom.mjs';
await import('./build.mjs');
await mkdir('.local',{recursive:true});
const db = new DatabaseSync('.local/preview.sqlite');
if(!db.prepare("SELECT name FROM sqlite_master WHERE name='accounts'").get()) db.exec(await readFile('database/schema.sql','utf8'));
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml'};
const portFlag=process.argv.indexOf('--port');
const port=Number(process.env.PORT || (portFlag>=0?process.argv[portFlag+1]:5173));
http.createServer(async(req,res)=>{
  try {
    const url=new URL(req.url,'http://'+req.headers.host);
    if(url.pathname==='/api/studio'){
      let chunks=[];for await(const c of req)chunks.push(c);
      const r=new Request(url,{method:req.method,headers:req.headers,body:req.method==='POST'?Buffer.concat(chunks):undefined});
      const reply=await handle(r,(sql,args=[])=>db.prepare(sql).all(...args),{setupCode:process.env.TEACHER_SETUP_CODE,client:req.socket.remoteAddress,download:id=>readFile('server/decks/'+id+'.pptx')});
      res.writeHead(reply.status,Object.fromEntries(reply.headers));res.end(Buffer.from(await reply.arrayBuffer()));return;
    }
    const p=path.resolve('build-web','.'+(url.pathname==='/'?'/index.html':url.pathname));
    if(!p.startsWith(path.resolve('build-web')+path.sep))throw Error();
    const data=await readFile(p);
    res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(data);
  } catch {res.writeHead(404);res.end('Page not found')}
}).listen(port,'0.0.0.0',()=>console.log('Listening on '+port));

