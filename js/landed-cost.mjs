export const OUNCE_GRAMS = 31.1034768;
export const fineness = Object.freeze({999:.999,916:.916,750:.750});
const positive = n => Number.isFinite(n) && n > 0;
const charge = n => Number.isFinite(n) && n >= 0;
const unavailable = reason => ({available:false,reason});
const dateOK = d => /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10)===d;

export function parity({gold,fx,purity,weight,duty=0,logistics=0,premium=0}) {
  if (![gold,fx,weight].every(positive) || !Object.hasOwn(fineness,purity) || ![duty,logistics,premium].every(charge)) return unavailable('Check price, currency, purity, weight and adjustments.');
  const raw=gold*fx/OUNCE_GRAMS*fineness[purity], dutyPerGram=raw*duty/100;
  const perGram=raw+dutyPerGram+logistics+premium, total=perGram*weight;
  return Number.isFinite(total)?{available:true,raw,dutyPerGram,logistics,premium,perGram,total}:unavailable('Result exceeds numeric range.');
}

export function customs(input,config,date,product,illustrative=false) {
  const market=parity({...input,duty:0});
  if (!market.available) return market;
  if (!config || (!illustrative && config.verified!==true)) return unavailable('No verified customs configuration.');
  if (!dateOK(date)||!dateOK(config.from)||!dateOK(config.until)||date<config.from||date>config.until||!product||config.product!==product||config.eligible!==true) return unavailable('Date or product outside applicable classification.');
  if (!illustrative && !/^https:\/\/.+/.test(config.source)) return unavailable('Missing notification source.');
  if (![config.tariffUSD10g,config.customsFX].every(positive)||config.tariffPurity!==Number(input.purity)) return unavailable('Matching tariff valuation and customs FX required.');
  const assessable=config.tariffUSD10g*config.customsFX/10, components={};
  if (!Array.isArray(config.charges)||!['BCD','AIDC'].every(k=>config.charges.some(c=>c?.name===k))) return unavailable('Duty schedule incomplete.');
  for(const component of config.charges){
    if(!component||typeof component.name!=='string')return unavailable('Invalid duty component.');
    const {name,base,percent}=component;
    if(!name||Object.hasOwn(components,name)||!charge(percent)) return unavailable('Invalid duty component.');
    const basis=base==='assessable'?assessable:base==='BCD'&&Object.hasOwn(components,'BCD')?components.BCD:null;
    if(basis===null)return unavailable('Unsupported assessment basis.');
    Object.defineProperty(components,name,{value:basis*percent/100,enumerable:true});
  }
  const dutyPerGram=Object.values(components).reduce((a,b)=>a+b,0);
  const perGram=market.raw+dutyPerGram+market.logistics+market.premium;
  return Number.isFinite(perGram*input.weight)?{available:true,illustrative,assessable,acquisition:market.raw,components,dutyPerGram,perGram,total:perGram*input.weight}:unavailable('Result exceeds numeric range.');
}

export function difference(value,reference,left={},right={}) {
  if(![value,reference].every(positive))return unavailable('Both observations required.');
  const compatible=dateOK(left.date)&&['AM','PM'].includes(left.session)&&Object.hasOwn(fineness,left.purity)&&['exclusive','inclusive'].includes(left.tax)&&left.valuation==='domestic bullion'&&['date','session','purity','tax','valuation'].every(k=>left[k]===right[k]);
  const delta=value-reference;
  return {available:true,compatible,delta,percent:100*delta/reference,label:compatible?(delta<0?'Discount':delta>0?'Premium':'At parity'):'Indicative difference'};
}

export function jewellery({rate,weight,mode,making,wastage,gst,tax}) {
  if(![rate,weight].every(positive)||![making,wastage,gst].every(charge)||!['inclusive','exclusive'].includes(tax)||!['percent','fixed','gram'].includes(mode))return unavailable('Check jewellery inputs and tax basis.');
  const metal=rate*weight/(tax==='inclusive'?1+gst/100:1);
  const makingCharge=mode==='percent'?metal*making/100:mode==='gram'?weight*making:making;
  const wastageCharge=metal*wastage/100,subtotal=metal+makingCharge+wastageCharge,taxAmount=subtotal*gst/100;
  return Number.isFinite(subtotal+taxAmount)?{available:true,metal,makingCharge,wastageCharge,subtotal,taxAmount,total:subtotal+taxAmount}:unavailable('Result exceeds numeric range.');
}

export function sensitivity(input,moves){
  if(!['gold','fx','duty','premium'].every(k=>Number.isFinite(moves[k])))return unavailable('Invalid scenario movement.');
  const before=parity(input),after=parity({...input,gold:input.gold+moves.gold,fx:input.fx+moves.fx,duty:(input.duty??0)+moves.duty,premium:(input.premium??0)+moves.premium});
  if(!before.available||!after.available)return unavailable('Scenario outside supported values.');
  return {available:true,before:before.total,after:after.total,change:after.total-before.total,percent:100*(after.total-before.total)/before.total,interaction:moves.gold*moves.fx/OUNCE_GRAMS*fineness[input.purity]*input.weight};
}

export function attribution(a,b){
  if(!a||!b||!dateOK(a.date)||!dateOK(b.date)||a.date>=b.date||!difference(a.observed,b.observed,{...a,date:b.date},b).compatible||!a.provider||a.provider!==b.provider||![a,b].every(x=>[x.gold,x.fx,x.observed].every(positive)&&charge(x.dutyPerGram)))return unavailable('Two comparable dated observations required.');
  const factor=fineness[a.purity]/OUNCE_GRAMS,gold=(b.gold-a.gold)*a.fx*factor,fx=(b.fx-a.fx)*a.gold*factor,interaction=(b.gold-a.gold)*(b.fx-a.fx)*factor,duty=b.dutyPerGram-a.dutyPerGram,total=b.observed-a.observed;
  return {available:true,from:a.date,to:b.date,total,gold,fx,interaction,duty,unexplained:total-gold-fx-interaction-duty};
}
