// Run locally with Chrome to measure actual readable cross-origin responses.
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
const dir=new URL('./',import.meta.url), token=randomUUID();
const registry=JSON.parse(await fs.readFile(new URL('providers.json',dir)));
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'gold-api-check-'));
let finish;
const complete=new Promise(resolve=>finish=resolve);
const server=http.createServer(async(req,res)=>{
 if(req.url==='/'+token&&req.method==='POST'){
   let body='';for await(const chunk of req)body+=chunk;
   res.end();finish(JSON.parse(body));return;
 }
 if(req.url==='/'){res.setHeader('Content-Type','text/html');res.end('<script type="module">import {run} from "./api-test.mjs";const r=await run('+JSON.stringify(registry)+');await fetch("/'+token+'",{method:"POST",body:JSON.stringify(r)})</script>');return}
 if(req.url==='/api-test.mjs'){res.setHeader('Content-Type','text/javascript');res.end(await fs.readFile(new URL('api-test.mjs',dir)));return}res.writeHead(404).end();
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--no-first-run','--disable-background-networking','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port],{stdio:'ignore',windowsHide:true});
let timeout;
try{
 const results=await Promise.race([complete,new Promise((_,reject)=>timeout=setTimeout(()=>reject(Error('Browser probe deadline')),420000))]);
 const target=new URL('diagnostic.json',dir),report=JSON.parse(await fs.readFile(target));
 report.browserResults=results;await fs.writeFile(target,JSON.stringify(report,null,2));console.log(results.map(r=>[r.id,r.http,r.cors,r.distinctDates]).join('\n'));
}finally{clearTimeout(timeout);chrome.kill();server.close();}
