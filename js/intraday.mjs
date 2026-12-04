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
// Unknown metadata fails closed. Any explicit provisional evidence wins over finality.
export function observationStatus(row, provider) {
  const originalStatus=row.status??null, provisionalFlag=row.provisional??null;
  const label=typeof originalStatus==='string'?originalStatus.trim().toLowerCase():originalStatus;
  const recognized=['final','provisional','preliminary'].includes(label);
  const contradictoryMetadata=recognized && typeof provisionalFlag==='boolean' &&
    (label==='final')===provisionalFlag;
  let status=null, statusReason='unknown status metadata', inferredStatus=false;
  if ((originalStatus===null || recognized) && (provisionalFlag===null || typeof provisionalFlag==='boolean')) {
    if(provisionalFlag===true || recognized){
      status=provisionalFlag===true && label!=='preliminary'?'provisional':label;
      statusReason=contradictoryMetadata?'conflict resolved as provisional':provisionalFlag===true?'explicit provisional flag':'provider status';
    } else if(provider==='Dharun' && ['AM','PM'].includes(row.session)){
      status=row.session==='PM'?'final':'provisional';
      inferredStatus=true;
      statusReason='Dharun session fallback';
    }
  }
  return {originalStatus,provisionalFlag,normalizedStatus:status,status,statusReason,inferredStatus,contradictoryMetadata};
}
export function assessObservation(row,provider,today){
  const metadata=observationStatus(row,provider),date=row.date;
  const value=provider==='Dharun'?row.perGram:row.value;
  let rejectionReason=null;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)rejectionReason='invalid date';
  else if(date>today)rejectionReason='future observation';
  else if(!weekday(date)||row.is_trading_day===false)rejectionReason='non-trading day';
  else if(row.filled_from)rejectionReason='carried forward';
  else if(!Number.isFinite(value)||value<=0)rejectionReason='invalid price';
  else if(provider==='Dharun'&&!['AM','PM'].includes(row.session))rejectionReason='unknown session';
  else if(!metadata.status)rejectionReason=metadata.statusReason;
  const referenceEligible=rejectionReason===null;
  const trainingRejectionReason=rejectionReason || (metadata.status!=='final'?'non-final observation':
    provider==='Dharun'&&row.session!=='PM'?'PM training series':
    provider==='Snapdata'&&row.is_trading_day!==true?'unconfirmed trading day':null);
  return {...metadata,referenceEligible,finalizedTrainingEligible:trainingRejectionReason===null,rejectionReason,trainingRejectionReason};
}
function rank(r) { return (r.session==='PM'?8:r.session==='AM'?4:0)+(r.status==='final'?2:0)+(r.provider==='Dharun'?1:0); }
export function benchmarks(k, dharun, snap, today=marketDate()) {
  const candidates=[];
  function add(r, provider, key, v) {
    const date=r.date, session=r.session||'Unspecified';
    const assessment=assessObservation(r,provider,today);
    if(assessment.referenceEligible)candidates.push({date,v,provider,key,session,purity:k,...assessment});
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
