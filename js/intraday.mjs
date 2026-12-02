const calendar = new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', hourCycle:'h23'});
export function marketDate(now = Date.now()) { return calendar.format(now).slice(0,10); }
function weekday(date) { return ![0,6].includes(new Date(date+'T00:00:00Z').getUTCDay()); }
export function benchmarkTTL(now) {
  const local = calendar.format(now), hour = Number(local.slice(11,13));
  return weekday(local.slice(0,10)) && hour >= 9 && hour < 21 ? 10*60000 : 6*3600000;
}
export function shouldFetch(now, success, attempt) {
  return !(now-success >= 0 && now-success < benchmarkTTL(now)) && !(now-attempt >= 0 && now-attempt < 10*60000);
}
function rank(r) { return (r.session==='PM'?6:r.session==='AM'?3:0)+(r.status==='final'?2:0)+(r.provider==='Dharun'?1:0); }
export function benchmarks(k, dharun, snap, today=marketDate()) {
  const candidates=[];
  function add(r, provider, key, v) {
    const date=r.date, session=r.session||'Unspecified';
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date>today||!weekday(date)||!Number.isFinite(v)||v<=0||r.filled_from||r.is_trading_day===false)return;
    const status=r.status??(provider==='Dharun'?(session==='PM'?'final':'provisional'):null);
    if(!['final','provisional','preliminary'].includes(status))return;
    candidates.push({date,v,provider,key,session,status,inferredStatus:r.status==null});
  }
  for(const r of dharun)if(['AM','PM'].includes(r.session))add(r,'Dharun','ibja'+k,r.perGram);
  for(const [key,rows] of snap)for(const r of rows)if(r.instrument==='XAU.'+k+'K')add(r,'Snapdata',key,r.value);
  function daily(rows) {
    const byDate=new Map();
    for(const r of rows)if(!byDate.has(r.date)||rank(r)>=rank(byDate.get(r.date)))byDate.set(r.date,r);
    return [...byDate.values()].sort((a,b)=>a.date.localeCompare(b.date));
  }
  return {daily:daily(candidates),providers:Object.fromEntries(['Dharun','Snapdata'].map(p=>[p,daily(candidates.filter(r=>r.provider===p)).at(-1)??null]))};
}
export function conditional(rows,reference) {
  const training=reference?rows.filter(r=>r.date<=reference.date):[];
  const last=training.at(-1);
  return {training,reference,modelDate:last?.date??null,factor:last?reference.v/last.v:null};
}
export function project(result,factor) {
  return result && factor>0 ? {...result,value:result.value*factor,low:result.low*factor,high:result.high*factor}:null;
}
