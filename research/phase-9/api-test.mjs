// Read-only public probes. The export contains selected fields, never raw headers or bodies.
const next=new Map();
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const positive=x=>Number.isFinite(x)&&x>0;
export function normalize(id,d){
 const obs=[];
 function add(date,value,instrument,session=null,status=null,filled=false){
   if(!date||!Number.isFinite(Date.parse(date))||!Number.isFinite(value))return;
   obs.push({date,value,instrument,session,status,filled:!!filled});
 }
 if(id.startsWith('ibja')){
   const p=d.data;
   if(p?.metal==='gold'&&p.purity===id.slice(4)&&p.unit==='10 grams')
    for(const r of p.rates||[])if(['AM','PM'].includes(r.session)&&positive(r.perGram)&&Math.abs(r.rupees/10-r.perGram)<.01)add(r.date,r.perGram,p.purity,r.session,r.status,r.filled_from);
 }else if(id==='fx'||id==='fxHistory'){for(const r of d)if(r.base==='USD'&&r.quote==='INR'&&positive(r.rate))add(r.date,r.rate,'USD/INR')}
 else if(id==='spot'&&d.xau?.unit==='troy_oz'&&d.xau.currency==='USD'&&positive(d.xau.price))add(d.price_as_of,d.xau.price,'XAU USD/oz');
 else if(id==='fallback'&&d.symbol==='XAU'&&d.currency==='USD'&&positive(d.price))add(d.updatedAt,d.price,d.currency==='USD'?'XAU USD':'XAU currency unconfirmed');
 else if(id==='history'&&d.symbol==='XAUUSD'&&d.currency==='USD'&&d.unit==='troy_oz'){for(const p of d.points||[])if(positive(p.c)&&p.l<=p.c&&p.c<=p.h)add(p.d,p.c,'XAUUSD')}
 else if(id==='dxy'&&d.symbol==='dxy'){for(const p of d.points||[])if(positive(p.t)&&positive(p.c))add(new Date(p.t*1000).toISOString(),p.c,'DXY')}
 else if(id.startsWith('india')||id==='treasury'){for(const p of d.observations||[])if(id==='treasury'?p.instrument==='UST10Y':d.unit?.currency==='INR'&&d.unit.quantity==='gram'&&/^XAU\.(18|22|24)K$/.test(p.instrument)&&positive(p.value))add(p.date,p.value,p.instrument,p.session,p.status,p.filled_from)}
 else if(id==='macro'&&d.schema==='xaudaily.readings/v1'){for(const [k,r] of Object.entries(d.readings||{}))for(const [i,m]of (r.months||[]).entries())add(m,r.vals?.[i],k)}
 else if(id.startsWith('news')&&Array.isArray(d.articles)){for(const a of d.articles){const date=a.seendate?.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/,'$1-$2-$3T$4:$5:$6Z');if(a.title&&date)add(date,1,a.domain||'unknown')}}
 const dates=[...new Set(obs.map(r=>r.date.slice(0,10)))].sort(),key=r=>[r.date,r.instrument,r.session].join('|'),seen=new Map();let duplicates=0,conflicting=0;
 for(const r of obs){if(seen.has(key(r))){duplicates++;if(seen.get(key(r))!==r.value)conflicting++}seen.set(key(r),r.value)}
 obs.sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
 const latest=obs.at(-1), missingWeekdays=[];
 const daily=!id.startsWith('news')&&id!=='macro';
 if(daily&&dates.length>1){const present=new Set(dates);for(let t=Date.parse(dates[0]);t<=Date.parse(dates.at(-1));t+=86400000){const day=new Date(t),date=day.toISOString().slice(0,10);if(day.getUTCDay()%6&&!present.has(date))missingWeekdays.push(date)}}
 return {validation:obs.length?'parsed; accuracy unverified':id.startsWith('news')&&d.articles?.length===0?'empty article list':'schema or instrument mismatch',shape:Object.keys(Array.isArray(d)?d[0]||{}:d).slice(0,25),recordCount:obs.length,distinctDates:dates.length,firstDate:dates[0]??null,observationDate:latest?.date??null,ageHours:latest?(Date.now()-Date.parse(latest.date))/3600000:null,duplicates:id.startsWith('news')?null:duplicates,conflicting,carried:obs.filter(r=>r.filled).length,missingWeekdayCount:daily?missingWeekdays.length:null,missingWeekdayExamples:missingWeekdays.slice(-5),preview:obs.slice(-2),dec3Comparison:id.startsWith('ibja')?obs.filter(r=>r.date==='2026-12-03'):undefined};
}
export async function probe(p){
 const browser=typeof window!=='undefined',host=new URL(p.url).host,now=Date.now();
 const wait=(next.get(host)||0)-now;
 if(wait>20000)return {...p,attemptedAt:new Date().toISOString(),runtime:browser?'browser':'node',http:null,cors:'not tested',worker:'not tested',durationMs:0,validation:'skipped',failure:'Retry-After / host cooldown',retryAt:new Date(next.get(host)).toISOString()};
 await pause(Math.max(0,wait));
 next.set(host,Date.now()+(p.provider==='GDELT'?6500:1500));
 const start=performance.now(),r={...p,attemptedAt:new Date().toISOString(),runtime:browser?'browser':'node',http:null,cors:browser?'unconfirmed':'not tested',worker:'not tested',failure:null};
 try{
  const res=await fetch(p.url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(18000)});
  r.http=res.status;if(browser)r.cors='readable';r.allowOrigin=res.headers.get('access-control-allow-origin');
  const retry=res.headers.get('retry-after');if(res.status===429||retry){const ms=retry&&/^\d+$/.test(retry)?+retry*1000:Date.parse(retry)-Date.now();next.set(host,Date.now()+Math.max(60000,ms||0));}
  if(!res.ok)throw Error('HTTP '+res.status);
  const data=await res.json();Object.assign(r,normalize(p.id,data));if(r.validation==='schema or instrument mismatch')r.failure=r.validation;
 }catch(e){r.failure=e.cause?.code||e.name+': '+e.message;r.validation='failed';if(browser&&r.http===null)r.cors='indeterminate: network, policy or CORS';}
 r.durationMs=Math.round(performance.now()-start);return r;
}
export async function run(list,onResult=()=>{}){
 const results=[];for(const p of list){const r=await probe(p);results.push(r);onResult(r)}return results;
}
if(typeof process!=='undefined'&&process.versions?.node){
 const fs=await import('node:fs/promises'),{pathToFileURL}=await import('node:url');
 if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const list=JSON.parse(await fs.readFile(new URL('providers.json',import.meta.url)));
  const results=await run(list,r=>console.log(r.id,r.http,r.validation,r.distinctDates??'',r.failure??''));
  await fs.writeFile(new URL('diagnostic.json',import.meta.url),JSON.stringify({generatedAt:new Date().toISOString(),results},null,2));
 }
}
