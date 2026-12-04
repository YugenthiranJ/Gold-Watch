import {parity, customs, difference, jewellery, sensitivity, attribution} from './landed-cost.mjs';

const groups=[
 ['Price formation',[
 ['purity','Fineness',['999','916','750'],'916'],['grams','Custom grams (blank uses selected weight)','optional',''],
 ['mode','Valuation',['Market parity','Customs'],'Market parity'],
 ['duty','Illustrative duty (%)','number',0],['logistics','Logistics (₹/g)','number',0],['premium','Premium adjustment (₹/g)','number',0]]],
 ['Customs scenario',[
 ['customMode','Configuration',['Verified','Illustrative'],'Verified'],['product','Bullion classification','text',''],
 ['from','Effective from','date',''],['until','Effective until','date',''],['tariff','Matching purity tariff (USD/10g)','optional',''],['customFX','Customs exchange rate (₹/USD)','optional',''],
 ['bcd','BCD (% of assessment)','number',0],['aidc','AIDC (% of assessment)','number',0],['other','Other charge (%)','number',0],['otherBase','Other charge basis',['assessable','BCD'],'assessable']]],
 ['Jewellery estimate',[
 ['rate','Gold rate (₹/g, blank uses IBJA)','optional',''],['tax','Source GST basis',['exclusive','inclusive'],'exclusive'],
 ['makingMode','Making charge units',['percent','fixed','gram'],'percent'],['making','Making charge','number',0],
 ['wastage','Wastage (% of net metal)','number',0],['gst','Illustrative sale GST (%)','number',0]]],
 ['Market sensitivity',[
 ['moveGold','Gold change (USD/oz)','number',0],['moveFX','FX change (₹/USD)','number',0],
 ['moveDuty','Duty change (percentage points)','number',0],['movePremium','Premium change (₹/g)','number',0]]]
];
export function assumptions(saved={}){
 const values={};
 for(const [,fields] of groups)for(const [key,,type,initial] of fields){
   const v=saved?.[key];
   values[key]=Array.isArray(type)?(type.includes(v)?v:initial):['string','number'].includes(typeof v)?String(v).slice(0,160):initial;
 }
 values.detailed=saved?.detailed===true;
 return values;
}
const number=v=>v===''||v==null?NaN:Number(v);
export function calculateFormation(context,saved,personal=false){
 const s=assumptions(saved),purity=Number(s.purity),weight=s.grams===''?context.weight:number(s.grams);
 const {gold,fx,date,benchmark:b,history}=context;
 const input={gold,fx,purity,weight,duty:number(s.duty),premium:number(s.premium),logistics:number(s.logistics)};
 const market=parity(input),config={verified:false,source:null,eligible:!!s.product.trim(),product:s.product,from:s.from,until:s.until,tariffPurity:purity,tariffUSD10g:number(s.tariff),customsFX:number(s.customFX),charges:[{name:'BCD',base:'assessable',percent:number(s.bcd)},{name:'AIDC',base:'assessable',percent:number(s.aidc)},{name:'Other',base:s.otherBase,percent:number(s.other)}]};
 const statutory=customs(input,config,date,s.product,s.customMode==='Illustrative'),selected=s.mode==='Customs'?statutory:market;
 const basis={purity,date:b?.date,session:b?.session,tax:'exclusive',valuation:'domestic bullion'};
 const comparison=difference(b?.v,selected.perGram,basis,{purity,valuation:'illustrative parity'});
 const manual=context.manual||{};
 const retail=Object.fromEntries(['city','shop'].map(key=>[key,difference(manual[key],b?.v,{purity,date:manual.date,session:manual.session,tax:manual.tax,valuation:manual.valuation},basis)]));
 const billInput={rate:s.rate===''?b?.v:number(s.rate),weight,tax:s.rate===''?'exclusive':s.tax,mode:s.makingMode,making:number(s.making),gst:number(s.gst),wastage:number(s.wastage)};
 const bill=personal||s.rate===''?{inputs:billInput,...jewellery(billInput)}:{available:false,reason:'Manual rate private'};
 const moves={gold:number(s.moveGold),fx:number(s.moveFX),duty:number(s.moveDuty),premium:number(s.movePremium)};
 const changes=attribution(history?.[0],history?.[1]);
 return {inputs:input,units:{gold:'USD/troy oz',fx:'INR/USD',weight:'g',purity:'parts per thousand',raw:'INR/g'},sources:context.sources,benchmark:b,mode:s.mode,market,config,customs:statutory,comparison,...(personal?{retail,manual}:{}),jewellery:bill,moves,sensitivity:sensitivity(input,moves),attribution:changes,checks:{rawFinite:market.available?Number.isFinite(market.raw):null,verifiedSettingsInactive:!config.verified&&(statutory.illustrative===true||!statutory.available),attributionReconciled:changes.available?Math.abs(changes.gold+changes.fx+changes.interaction+changes.duty+changes.unexplained-changes.total)<1e-8:null}};
}
const display=n=>Number.isFinite(n)?n.toLocaleString('en-IN',{maximumFractionDigits:2}):'—';
export function renderFormation(root,saved,context,save){
 if(!root.childElementCount){
   const details=document.createElement('details'),summary=document.createElement('summary');
   summary.textContent='Detailed analysis and assumptions';details.append(summary);root.append(details);
   details.addEventListener('toggle',()=>{if(details.open!==assumptions(saved()).detailed)save('detailed',details.open)});
   for(const [title,fields] of groups){
     const section=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=title;section.append(legend);details.append(section);
     for(const [key,label,type] of fields){
       const wrap=document.createElement('label');wrap.textContent=label+' ';
       const control=document.createElement(Array.isArray(type)?'select':'input');control.dataset.assumption=key;
       if(Array.isArray(type))for(const option of type)control.add(new Option(option,option));
       else {control.type=['number','optional'].includes(type)?'number':type;if(control.type==='number')control.step='any';}
       control.onchange=()=>save(key,control.value);wrap.append(control);section.append(wrap);
     }
   }
   const output=document.createElement('div');output.className='grid';root.prepend(output);
 }
 const values=assumptions(saved());root.querySelector('details').open=values.detailed;
 for(const el of root.querySelectorAll('[data-assumption]'))el.value=values[el.dataset.assumption];
 const r=calculateFormation(context,values,true),out=root.firstElementChild;out.replaceChildren();
 function line(label,value){const el=document.createElement('p');const strong=document.createElement('strong');strong.textContent=label+' · ';el.append(strong,value);out.append(el);}
 const m=r.market,c=r.customs,b=r.benchmark,j=r.jewellery,sim=r.sensitivity,a=r.attribution;
 line('Raw international conversion',m.available?'₹'+display(m.raw)+'/g':m.reason);
 const selected=r.mode==='Customs'?c:m;
 line(r.mode==='Customs'?(c.illustrative?'Illustrative customs scenario':'Statutory estimate'):'Theoretical market parity',selected.available?'₹'+display(selected.perGram)+'/g · ₹'+display(selected.total)+' for '+display(r.inputs.weight)+' g':selected.reason);
 line('Observed IBJA',b?'₹'+display(b.v)+'/g · '+[b.provider,b.date,b.session,b.status,b.date===context.date?'current market date':'older observation'].join(' · '):'Unavailable');
 line(r.comparison.label||'Benchmark comparison',r.comparison.available?'₹'+display(r.comparison.delta)+'/g ('+display(r.comparison.percent)+'%) · benchmark minus estimate':r.comparison.reason);
 if(!values.detailed)return;
 line('Reference timestamps',[context.sources.gold,context.sources.goldAsOf||'unknown spot time',context.sources.fx,context.sources.fxDate||'unknown FX observation time',context.sources.benchmarkFetchedAt?'Benchmark retrieved '+new Date(context.sources.benchmarkFetchedAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST':'Benchmark fetch time unavailable'].join(' · '));
 line('Attribution basis','Same-date daily close and FX reference versus final PM benchmark. Duty change assumed zero without a verified historical schedule.');
 line('Market adjustments per gram','Duty ₹'+display(m.dutyPerGram)+' · logistics ₹'+display(m.logistics)+' · premium ₹'+display(m.premium));
 if(r.mode==='Customs'&&c.available)line('Customs per gram','Acquisition ₹'+display(c.acquisition)+' · assessment ₹'+display(c.assessable)+' · '+Object.entries(c.components).map(([k,v])=>k+' ₹'+display(v)).join(' · '));
 for(const key of ['city','shop']){const d=r.retail[key];line(key==='city'?'Chennai observation':'Shop observation',r.manual[key]>0?'₹'+display(r.manual[key])+'/g · '+[r.manual.source||'Manual',r.manual.locality||'Locality unknown',r.manual.date,r.manual.session||'session unknown',r.manual.tax||'tax basis unknown',d.label||'Comparison unavailable','₹'+display(d.delta)+'/g'].join(' · '):'Unavailable');}
 line('Jewellery estimate',j.available?'Metal ₹'+display(j.metal)+' + making ₹'+display(j.makingCharge)+' + wastage ₹'+display(j.wastageCharge)+' + illustrative GST ₹'+display(j.taxAmount)+' = ₹'+display(j.total):j.reason);
 line('Market sensitivity',sim.available?'₹'+display(sim.before)+' → ₹'+display(sim.after)+' · change ₹'+display(sim.change)+' ('+display(sim.percent)+'%)':sim.reason);
 line('Daily change attribution (₹/g)',a.available?[a.from+' → '+a.to,...['gold','fx','interaction','duty','unexplained','total'].map(k=>k+' '+display(a[k]))].join(' · '):a.reason);
}
