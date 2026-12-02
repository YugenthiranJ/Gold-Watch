import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

export async function releaseChecks(profile, origin, capture) {
  const port=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0];
  const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
  const ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
  await new Promise(resolve=>ws.onopen=resolve);
  let sequence=0;const pending=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(!pending.has(m.id))return;const {resolve,reject}=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(m.error.message)):resolve(m.result)};
  function command(method,params={}){return new Promise((resolve,reject)=>{pending.set(++sequence,{resolve,reject});ws.send(JSON.stringify({id:sequence,method,params}))})}
  async function evaluate(expression){
    const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
    return r.result.value;
  }
  const checks={},widths=[320,350,360,390,430,512,600,768,1024,1280,1920];
  for(const width of widths){
    const dpr=width<=600?2:1;
    await command('Emulation.setDeviceMetricsOverride',{width,height:width<=600?844:900,deviceScaleFactor:dpr,mobile:false});
    for(const theme of ['light','dark'])for(const mode of ['simple','detailed']){
      const result=await evaluate(`window.fixtureLayout(${JSON.stringify({theme,mode,width,dpr})})`);
      assert.equal(result,'pass',width+' '+theme+' '+mode+' '+result);checks[[width,theme,mode].join('/')]=result;
    }
    if(capture&&[390,1280].includes(width)){
      await evaluate(width===1280?"window.fixtureLayout({width:1280,dpr:1,theme:'light',mode:'simple'}).then(()=>document.getElementById('tab-forecast').click())":"document.getElementById('tab-overview').click()");
      await evaluate("document.querySelector('.brand img').decode()");
      const shot=await command('Page.captureScreenshot',{format:'png'});
      fs.writeFileSync('docs/screenshots/gold-watch-'+width+'.png',Buffer.from(shot.data,'base64'));
    }
  }
  await command('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:2,mobile:false});
  checks.landscape=await evaluate("window.fixtureLayout({width:844,dpr:2,theme:'light',mode:'simple'})");
  assert.equal(checks.landscape,'pass');
  await command('Emulation.setPageScaleFactor',{pageScaleFactor:2});
  assert.equal(await evaluate('visualViewport.scale'),2);
  checks.zoom200='pass';
  await command('Emulation.setPageScaleFactor',{pageScaleFactor:1});
  ws.close();return checks;
}
