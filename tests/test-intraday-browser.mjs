import {createHash} from 'node:crypto';
import {releaseChecks} from './test-release-ui.mjs';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn,execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'gold-watch-test-'));
async function browserChecks(){
  const dates=[];
  for(let i=400;i>0;i--){
    const day=new Date(Date.parse('2026-12-02')-i*86400000);
    if(day.getUTCDay()%6)dates.push(day.toISOString().slice(0,10));
  }
  const store=(key,raw)=>{contexts.clear(); cache[key]={raw,fetchedAt:Date.now()}};
  store('history',{symbol:'XAUUSD',currency:'USD',unit:'troy_oz',points:dates.map((d,i)=>({d,c:2000+i,l:1999+i,h:2001+i}))});
  store('fxHistory',dates.map(date=>({base:'USD',quote:'INR',date,rate:84})));
  const verify=(v,name)=>{if(!v)throw Error(name)};
  store('spot',{xau:{currency:'USD',unit:'troy_oz',price:2287},price_as_of:'2026-12-02T07:59Z',fx_rates:{INR:84}});
  store('newsGold',{articles:[{language:'English',title:'Gold prices rise as '+('international bullion buyers assess the dollar outlook '.repeat(12)),url:'https://example.com/gold',seendate:'20261202T070000Z'}]});
  const observations=[18,22,24].flatMap(k=>dates.map((date,i)=>({date,instrument:'XAU.'+k+'K',value:k*399+i,status:'final',is_trading_day:true})));
  store('indiaHistory',{unit:{quantity:'gram',currency:'INR'},observations});
  store('india',{unit:{quantity:'gram',currency:'INR'},observations:[{date:'2026-12-02',instrument:'XAU.22K',value:11001,status:'provisional',is_trading_day:true}]});
  selectTab('forecast');
  $('forecastSource').value='snap';renderForecast();
  verify(graphPoints.findLast(p=>!p.h).status==='provisional','Snapdata provisional graph');
  verify(seriesContext('snap',22).training.at(-1).date==='2026-12-01','Snapdata training cutoff');
  $('forecastSource').value='anchored';
  verify($('dashboardNav').children.length===8,'tab count');
  const metadataChecks={};
  for(const [k,purity] of [[18,'750'],[22,'916'],[24,'999']]){
    const rates=dates.map((date,i)=>({date,session:'PM',perGram:k*400+i,rupees:10*(k*400+i)}));
    const today='2026-12-02';
    rates.push({date:today,session:'AM',perGram:k*500,rupees:k*5000});
    rates.push({date:today,session:'PM',perGram:k*499,rupees:k*4990,status:'provisional'});
    store('ibja'+k,{data:{metal:'gold',unit:'10 grams',purity,rates}});
    verify(forecastRows('dharun',k).at(-1).date===dates.at(-1),'provisional PM excluded from training');
    rates.pop();
    changeUnits('purity',k);
    settings.buying={...defaults,purity:k,source:'benchmark'};
    for(const stage of ['AM','provisional PM','final PM']){
      const session=stage==='AM'?'AM':'PM';
      if(stage==='final PM')rates.pop();
      if(session==='PM')rates.push({date:today,session,perGram:k*501,rupees:k*5010,provisional:stage==='provisional PM'});
      contexts.clear();renderForecast();renderBuying();
      const origin=graphPoints.findLast(p=>!p.h);
      const reference=seriesContext('anchored',k).reference;
      const expected=stage==='final PM'?'final':'provisional';
      verify(origin.status===expected&&buyingSnapshot.quote.status===expected,'normalized reference status');
      verify(forecastRows('dharun',k).at(-1).date===(stage==='final PM'?today:dates.at(-1)),'training cutoff by status');
      verify($('forecastCards').textContent.includes(money(graphPoints.find(p=>p.h===1).value)),'forecast card point');
      verify(origin.date===today&&origin.session===session&&origin.value===buyingSnapshot.quote.v,'daily reference');
      verify(graphPoints.filter(p=>p.date===today).length===1,'duplicate date');
      verify(buyingSnapshot.assessment.outlook.length===4,'horizons');
      for(const p of graphPoints.filter(p=>p.h)){
        const f=buyingSnapshot.assessment.outlook.find(f=>f.h===p.h);
        verify(p.value===f.value&&p.low===f.low&&p.high===f.high&&p.date===f.date,'outlook mismatch');
      }
      metadataChecks[k+'K '+stage+' reference, training and outlook']='pass';
    }
    const prior=cache['ibja'+k];
    await fetchOne('ibja'+k,true);
    verify(prior===cache['ibja'+k]&&health['ibja'+k].startsWith('Failed'),'retain cache on failure');
  }
  const uiChecks={...metadataChecks};
  const check=(name,valid)=>{verify(valid,name);uiChecks[name]='pass'};
  window.fixtureLayout=async({theme,mode,width,dpr})=>{
    if(settings.theme!==theme)$('theme').click();
    settings.layout={...settings.layout,mode};applyLayout();
    for(const id of Object.keys(sections)){
      selectTab(id);
      const tab=$('tab-'+id),panel=$('section-'+id);
      if(tab.getAttribute('aria-selected')!=='true'||tab.getAttribute('aria-controls')!==panel.id||panel.getAttribute('aria-labelledby')!==tab.id)return 'selection semantics';
      const bar=$('dashboardNav').getBoundingClientRect(),button=tab.getBoundingClientRect();
      if(button.left<bar.left-1||button.right>bar.right+1)return 'active tab clipped';
      if(document.documentElement.scrollWidth>width)return id+' overflows '+document.documentElement.scrollWidth;
      if([...$('dashboard').children].filter(p=>p.getClientRects().length).length!==1)return 'panel count';
      for(const c of $('section-'+id).querySelectorAll('canvas'))if(c.clientWidth&&Math.abs(c.width-c.clientWidth*dpr)>1)return c.id+' DPR mismatch';
    }
    return 'pass';
  };
  selectTab('conversion');
  const weightField=$('formation').querySelector('[data-assumption="grams"]');
  weightField.value='2.75';weightField.dispatchEvent(new Event('change'));
  check('formationPersistence',JSON.parse(localStorage.getItem(key)).formation.grams==='2.75');
  settings.formation.detailed=true;showFormation();
  const matrixResponse=await sendResult('/matrix');
  if(!matrixResponse.ok)throw Error(await matrixResponse.text());
  const responsive=await matrixResponse.json();
  selectTab('forecast');
  document.querySelector('[data-horizon="7"]').click();
  check('jumpInspection',graphPoints[selectedPoint]?.h===7);
  $('forecastGraph').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
  check('keyboardInspection',graphPoints[selectedPoint]?.h===3);
  const rect=$('forecastGraph').getBoundingClientRect();
  $('forecastGraph').dispatchEvent(new PointerEvent('pointerdown',{clientX:rect.left+30,pointerType:'touch',bubbles:true}));
  check('touchPointer',selectedPoint>=0&&!graphPoints[selectedPoint].h);
  const oldClick=HTMLAnchorElement.prototype.click;let png;
  HTMLAnchorElement.prototype.click=function(){png=this.href};
  $('chartExport').click();HTMLAnchorElement.prototype.click=oldClick;
  const img=new Image();img.src=png;await img.decode();
  check('png1600x460',img.width===1600&&img.height===460);
  const unchanged=$('forecastGraph').toDataURL();selectTab('retail');render();check('hiddenChartStable',$('forecastGraph').toDataURL()===unchanged);
  selectTab('forecast');
  const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
  check('uniqueIds',ids.length===new Set(ids).size);
  check('branding',document.querySelector('.brand img').naturalWidth>0);
  check('sectionNesting',Object.keys(sections).every(id=>$('section-'+id).parentElement===$('dashboard')));
  const manifest=await (await sendResult('manifest.json')).json();
  check('manifest',manifest.name==='Gold Watch 2.2.0'&&manifest.scope==='./'&&manifest.start_url==='./');
  for(const icon of manifest.icons){const im=new Image();im.src=icon.src;await im.decode();check(icon.src,im.naturalWidth+'x'+im.naturalHeight===icon.sizes)}
  const noRequests=window.fixtureFetchCount;for(const id of Object.keys(sections))selectTab(id);check('switchWithoutFetch',noRequests===window.fixtureFetchCount);
  selectTab('forecast');
  for(const [id,owner] of Object.entries({chartExport:'forecast',fxMini:'history',marketSignals:'indicators',newsCards:'intelligence',retailWeight:'retail'}))check('owner-'+id,$(id).closest('[data-section]').dataset.section===owner);
  $('customize').click();check('settingsIsolation',[...$('dashboard').children].every(e=>e.hidden));
  $('closeLayout').click();check('focusRestore',document.activeElement===$('customize'));
  const saved=settings.layout;settings.layout={...saved,hidden:Object.keys(sections)};applyLayout();
  check('allHiddenRecovery',!$('recover').hidden);$('recoverLayout').click();
  $('resetLayout').click();$('closeLayout').click();
  check('layoutRecovery',$('dashboardNav').children.length===8);
  const previousPlan=JSON.stringify(settings.buying);
  settings.layout={...settings.layout,hidden:['retail','conversion']};applyLayout();selectTab('forecast');$('forecastPurity').value=18;$('forecastPurity').dispatchEvent(new Event('change'));check('hiddenTabUnits',settings.presentation.purity===18&&!$('forecastPurity').closest('[role=tabpanel]').hidden);settings.layout={...settings.layout,hidden:[]};applyLayout();
  for(const k of [18,22,24])for(const w of [1,8,10]){
    changeUnits('weight',w);changeUnits('purity',k);
    check('units-'+k+'-'+w,Number($('forecastPurity').value)===k&&Number($('retailWeight').value)===w&&Number($('weight').value)===w&&JSON.stringify(settings.buying)===previousPlan);
  }
  check('persistedSettings',JSON.parse(localStorage.getItem(key)).presentation.weight===10);
  await persist();check('indexedDB',!!(await dbOp('readonly',s=>s.get('snapshot'))).ibja24);
  const order=['overview','buying','conversion','history','retail','forecast','intelligence','indicators'];
  check('intentionalOrder',layout({version:1,order}).order.join()===order.join());
  $('customize').click();const reorder=$('layoutControls').querySelector('button[aria-label="Move down Overview"]');reorder.focus();reorder.click();
  check('reorderFocus',document.activeElement.getAttribute('aria-label')==='Move down Overview');$('resetLayout').click();$('closeLayout').click();
  const backupClick=HTMLAnchorElement.prototype.click,backupURL=URL.createObjectURL;let backupBlob;
  HTMLAnchorElement.prototype.click=()=>{};URL.createObjectURL=b=>{backupBlob=b;return 'blob:backup'};
  $('export').click();URL.createObjectURL=backupURL;HTMLAnchorElement.prototype.click=backupClick;
  const backup=JSON.parse(await backupBlob.text());
  async function restore(data){
    const dt=new DataTransfer();dt.items.add(new File([JSON.stringify(data)],'fixture.json',{type:'application/json'}));
    $('import').files=dt.files;await $('import').onchange();
  }
  await restore({...backup,presentation:{weight:1,purity:18}});
  check('backupRestore',settings.presentation.weight===1&&settings.presentation.purity===18);
  const legacy={...backup};delete legacy.presentation;delete legacy.formation;await restore(legacy);check("formationMigration",settings.formation.grams==="");check('legacyBackup',settings.presentation.weight===1&&$('status').textContent.includes('imported'));
  await restore({...backup,version:99});check('invalidBackup',$('status').textContent.includes('failed'));
  await restore(backup);
  check('formationBackup',settings.formation.grams==='2.75');
  const frame=document.createElement('iframe');frame.hidden=true;
  async function loadPage(url){await new Promise(resolve=>{frame.onload=resolve;frame.src=url;document.body.append(frame)})}
  async function until(test){for(let i=0;i<120;i++){if(await test())return;await new Promise(r=>setTimeout(r,50))}throw Error('Release transition timed out '+test+' · '+JSON.stringify(await caches.keys()))}
  await loadPage('/project/');await frame.contentWindow.navigator.serviceWorker.ready;
  await until(async()=> (await caches.keys()).includes('gold-watch-shell-2.1-layout'));
  await until(async()=>{const reg=await navigator.serviceWorker.getRegistration('/project/');return reg?.scope.endsWith('/project/')&&reg.active?.state==='activated'});await sendResult('/release-upgrade');
  const registration=await navigator.serviceWorker.getRegistration('/project/');await registration.update();
  await until(async()=> (await caches.keys()).includes('gold-watch-shell-2.2.0')&&(await caches.open('gold-watch-shell-2.2.0')).match('/project/index.html'));
  await loadPage('about:blank');
  await until(async()=>!(await caches.keys()).includes('gold-watch-shell-2.1-layout'));
  check('workerUpgrade',true);
  const shell=await caches.open('gold-watch-shell-2.2.0');
  const cachedAssets=(await shell.keys()).filter(r=>new URL(r.url).pathname.startsWith('/project/'));
  check('precacheAssets',['','index.html','css/style.css','js/app.js','js/prediction.js','js/intraday.mjs','tests/intraday-checks.mjs','js/buying.mjs','js/intelligence.mjs','js/layout.mjs','js/landed-cost.mjs','js/formation-ui.mjs','assets/icon.svg','assets/icon-192.png','assets/icon-512.png','manifest.json'].every(asset=>cachedAssets.some(r=>new URL(r.url).pathname==='/project/'+asset))&&(await Promise.all(cachedAssets.map(r=>shell.match(r)))).every(response=>response.ok));
  await loadPage('/project/');await until(()=>!!frame.contentWindow.navigator.serviceWorker.controller);
  await sendResult('/release-disconnect');await loadPage('/project/index.html');
  await until(()=>frame.contentDocument.querySelectorAll('[role=tab]').length===8);
  check('offlineNestedReload',frame.contentDocument.title==='Gold Watch 2.2.0');
  check('offlinePersistedRates',frame.contentDocument.getElementById('retailWeight').value==='10');frame.contentDocument.getElementById('tab-overview').click();await until(()=>frame.contentDocument.getElementById('dailyRates').textContent.includes('12,024'));check('offlineBenchmark',true);
  frame.remove();
  selectTab('forecast');
  let start=performance.now();for(let i=0;i<5;i++)selectTab('forecast');const repeatRenderMs=performance.now()-start;
  let blob;
  URL.createObjectURL=b=>{blob=b;return 'blob:test'};
  HTMLAnchorElement.prototype.click=()=>{};
  exportDiagnostics();
  const diagnostic=JSON.parse(await blob.text());diagnostic.fixture={repeatRenderMs,uiChecks,responsive,kind:"Deterministic test data"};await sendResult('/result',{method:'POST',body:JSON.stringify(diagnostic)});
}
function setup(){
  const Clock=Date;
  window.Date=class extends Clock{constructor(...args){super(...(args.length?args:[Date.now()]))}static now(){return Clock.parse('2026-12-02T08:00Z')}};
  window.sendResult=window.fetch.bind(window);
  window.fixtureFetchCount=0;window.fetch=async()=>{window.fixtureFetchCount++;throw Error('Simulated API failure')};
  window.addEventListener('error',e=>sendResult('/error',{method:'POST',body:e.message}));
}
let chrome,releaseMode='legacy';
const server=http.createServer(async(req,res)=>{
  if(req.url==='/matrix'){try{const result=await releaseChecks(tmp,'http://127.0.0.1:'+server.address().port,!!process.env.GOLD_DIAGNOSTIC);res.end(JSON.stringify(result))}catch(e){res.writeHead(500).end(e.stack)}return}
  if(['/result','/error'].includes(req.url)){
    let body='';for await(const chunk of req)body+=chunk;res.end();
    chrome.kill();server.close();
    assert.notEqual(req.url,'/error',body);
    const report=JSON.parse(body);
    assert.deepEqual(report.runtimeErrors,[]);
    for(const group of ['intradayChecks','dashboardChecks','buyingChecks','intelligenceChecks'])
      for(const [name,pass] of Object.entries(report[group]))assert.ok(pass,name);
    const outputs=Object.fromEntries(Object.entries(report.series).map(([k,v])=>[k,v.forecasts]));
    assert.ok(report.formation.units && report.formation.comparison && report.formation.checks);
    const digest=createHash('sha256').update(JSON.stringify(outputs)).digest('hex');
    assert.equal(digest,'e0439076f7f7bb64aacb61547cc3022ebe06915c10d0f5a7e15b792a493dd383','Phase 8 outputs changed');
    report.fixture.numericalRegression={status:'pass',sha256:digest,series:14,horizons:56};
    Object.assign(report.testResults,report.fixture.uiChecks,report.fixture.responsive,{png:report.fixture.uiChecks.png1600x460,backupRoundTrip:report.fixture.uiChecks.backupRestore,offlineReload:report.fixture.uiChecks.offlineNestedReload,numericalRegression:'pass'});
    const file=path.join(tmp,'diagnostic.json');
    fs.writeFileSync(file,body);if(process.env.GOLD_DIAGNOSTIC)fs.writeFileSync(process.env.GOLD_DIAGNOSTIC,JSON.stringify(report,null,2));
    execFileSync(process.execPath,['tests/test.mjs',file]);
    console.log('Browser integration and diagnostic regressions passed for',Object.keys(report.series).length,'series.');
    process.exit(0);
  }
  if(req.url==='/release-upgrade'){releaseMode='new';res.end();return}
  if(req.url==='/release-disconnect'){releaseMode='offline';res.end();return}
  const nested=req.url.startsWith('/project/');
  if(nested&&releaseMode==='offline'){req.socket.destroy();return}
  const asset=nested?req.url.slice(9):req.url.slice(1);
  const name=asset||'index.html';
  if(!["index.html","manifest.json","sw.js","css/style.css","js/app.js","js/buying.mjs","assets/icon-192.png","assets/icon-512.png","assets/icon.svg","js/intelligence.mjs","js/intraday.mjs","js/layout.mjs","js/landed-cost.mjs","js/formation-ui.mjs","js/prediction.js","tests/intraday-checks.mjs"].includes(name)){res.writeHead(404).end();return}
  let content=fs.readFileSync(name);
  if(name==='index.html')content=content.toString().replace('<script type="module"', '<script>('+setup.toString()+')()</script><script type="module"');
  if(nested&&name==='sw.js'&&releaseMode==='legacy')content=content.toString().replace('gold-watch-shell-2.2.0','gold-watch-shell-2.1-layout');
  if(!nested&&name==='js/app.js')content=content+'\nawait ('+browserChecks.toString()+")().catch(e=>sendResult('/error',{method:'POST',body:e.stack}));";
  res.setHeader('Content-Type',name.endsWith('js')?'text/javascript':name.endsWith('html')?'text/html':name.endsWith('css')?'text/css':name.endsWith('svg')?'image/svg+xml':name.endsWith('png')?'image/png':name.endsWith('json')?'application/manifest+json':'application/octet-stream');
  res.end(content);
});
server.listen(0,'127.0.0.1',()=>{
  chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless','--remote-debugging-port=0','--disable-gpu','--disable-background-networking','--no-first-run','--user-data-dir='+tmp,'http://127.0.0.1:'+server.address().port],{windowsHide:true,stdio:'ignore'});
  setTimeout(()=>{chrome.kill();console.error('Browser fixture timed out');process.exit(1)},90000).unref();
});
