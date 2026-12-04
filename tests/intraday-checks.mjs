import {assessObservation,benchmarks,benchmarkTTL,marketDate,shouldFetch,conditional,project} from '../js/intraday.mjs';

export function intradayChecks() {
  const today='2026-12-02', yesterday='2026-12-01';
  const am={date:today,session:'AM',perGram:101}, pm={...am,session:'PM',perGram:103};
  const previous={...pm,date:yesterday,perGram:100};
  const pick=(rows,snap=[],k=22,date=today)=>benchmarks(k,rows,[['india',snap]],date);
  const snap={instrument:'XAU.22K',value:104,date:today,status:'provisional',is_trading_day:true};
  const morning=pick([previous,am]).daily.at(-1);
  const evening=pick([pm,previous,am]);
  const rows=[{date:yesterday,v:50},{date:'2026-12-03',v:200}];
  const c=conditional(rows,morning), f=project({value:55,low:45,high:60},c.factor);
  const now=Date.parse(today+'T06:00Z');
  const checks={
    amOnly:morning.session==='AM'&&morning.v===101,
    pmSupersedesAM:evening.daily.length===2&&evening.daily.at(-1).v===103,
    provisional:pick([previous],[snap]).daily.at(-1).status==='provisional',
    missing:pick([],[]).daily.length===0,
    holiday:pick([previous],[{...snap,filled_from:yesterday}]).daily.at(-1).date===yesterday,
    weekend:pick([{...am,date:'2026-12-05'},pm],[],22,'2026-12-06').daily.at(-1).date===today,
    distinctDates:c.modelDate===yesterday&&c.reference.date===today&&c.training.length===1,
    projectedRange:[f.low,f.value,f.high].every((x,i)=>Math.abs(x-[90.9,111.1,121.2][i])<1e-9),
    providerDiscrepancy:pick([pm],[snap]).providers.Snapdata.v===104&&pick([pm],[snap]).daily.at(-1).v===103,
    staleCache:shouldFetch(now,now-3600000)&&!shouldFetch(now,now-60000),
    failureCooldown:!shouldFetch(now,undefined,now-60000)&&shouldFetch(now,undefined,now-610000),
    kolkataRollover:marketDate(Date.parse('2026-12-01T19:00Z'))===today,
    weekendRefresh:benchmarkTTL(Date.parse('2026-12-05T06:00Z'))>benchmarkTTL(now)
  };
  for(const k of [18,22,24]) checks['purity'+k]=pick([], [18,22,24].map(p=>({...snap,instrument:'XAU.'+p+'K',value:p*100})),k).daily.at(-1)?.v===k*100;
  for(const [name,fields,status,train,conflict] of [
    ['pmFlagOnly',{provisional:true},'provisional',false,false],
    ['pmFalseFlag',{provisional:false},'final',true,false],
    ['explicitProvisional',{status:'provisional'},'provisional',false,false],
    ['explicitFinal',{status:'final'},'final',true,false],
    ['conflictingFinal',{status:'final',provisional:true},'provisional',false,true],
    ['conflictingProvisional',{status:'provisional',provisional:false},'provisional',false,true],
    ['amWithoutStatus',{session:'AM'},'provisional',false,false],
    ['unknownStatus',{status:'withdrawn'},null,false,false],
    ['invalidFlag',{provisional:'false'},null,false,false]
  ]){
    const decision=assessObservation({...pm,...fields},'Dharun',today);
    checks[name]=decision.normalizedStatus===status && decision.referenceEligible===!!status &&
      decision.finalizedTrainingEligible===train && decision.contradictoryMetadata===conflict &&
      (status!==null||!!decision.rejectionReason);
  }
  const provisionalPM={...pm,provisional:true};
  checks.flaggedReference=pick([previous,am,provisionalPM]).daily.at(-1).status==='provisional';
  checks.finalReplacement=pick([provisionalPM,{...pm,status:'final',perGram:105}]).daily.at(-1).v===105;
  checks.snapConflictExcluded=!assessObservation({...snap,status:'final',provisional:true},'Snapdata',today).finalizedTrainingEligible;
  return checks;
}
