import assert from 'node:assert/strict';
import {parity,customs,difference,jewellery,sensitivity,attribution} from '../js/landed-cost.mjs';
import {calculateFormation,assumptions} from '../js/formation-ui.mjs';

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} vs ${expected}`);
const input={gold:3110.34768,fx:80,purity:999,weight:1};
for(const p of [999,916,750])for(const w of [1,8,10,2.35])close(parity({...input,purity:p,weight:w}).total,8*p*w);
for(const key of ['gold','fx','weight'])for(const v of [null,undefined,0,-1,NaN,Infinity,'1'])assert.equal(parity({...input,[key]:v}).available,false);
assert.equal(parity({...input,purity:24}).available,false);
const cfg={verified:true,from:'2026-01-01',until:'2026-01-31',source:'https://example.org/fixture',eligible:true,product:'fixture',customsFX:70,tariffUSD10g:100,tariffPurity:999,charges:[{name:'BCD',base:'assessable',percent:10},{name:'AIDC',base:'assessable',percent:1},{name:'other',base:'BCD',percent:2}]};
const calc=(changes,date='2026-01-01')=>customs(input,{...cfg,...changes},date,'fixture');
for(const date of [cfg.from,cfg.until])close(calc({},date).perGram,7992+70+7+1.4);
for(const date of ['2025-12-31','2026-02-01','2026-02-30'])assert.equal(calc({},date).available,false);
for(const patch of [{verified:false},{customsFX:0},{tariffUSD10g:null},{source:''},{eligible:false},{product:'other'},{tariffPurity:916}])assert.equal(calc(patch).available,false);
const basis={date:cfg.from,purity:999,tax:'exclusive',valuation:'domestic bullion',session:'AM',provider:'fixture'};
assert.equal(difference(8100,8000,basis,basis).compatible,true);
for(const patch of [{session:'PM'},{date:cfg.until},{tax:'inclusive'},{purity:916},{valuation:'unknown'}])assert.equal(difference(8100,8000,basis,{...basis,...patch}).compatible,false);
for(const [mode,making] of [['percent',10],['fixed',20],['gram',10]])for(const tax of ['inclusive','exclusive']){
 const j=jewellery({rate:tax==='exclusive'?100:103,weight:2,mode,making,wastage:5,gst:3,tax});
 close(j.total,230*1.03);close(j.metal,200);
}
const moves={gold:10,fx:1,premium:2,duty:1},sim=sensitivity(input,moves);
close(sim.after,parity({...input,gold:input.gold+10,fx:81,premium:2,duty:1}).total);
const prev={...basis,...input,observed:8100,dutyPerGram:3},curr={...prev,date:cfg.until,gold:input.gold+10,fx:81,observed:8300,dutyPerGram:4};
const a=attribution(prev,curr);close(a.gold+a.fx+a.duty+a.interaction+a.unexplained,200);close(a.interaction,sim.interaction);
assert.equal(attribution(prev,{...curr,session:'PM'}).available,false);
const context={...input,date:cfg.from,benchmark:{...basis,v:8100},manual:{shop:9999},history:[prev,curr]};
const r=calculateFormation(context,{duty:9,gst:0,grams:'1'});
close(r.jewellery.total,8100);assert.equal(r.manual,undefined);assert.equal(r.comparison.compatible,false);
assert.equal(calculateFormation(context,{rate:1234}).jewellery.available,false);
assert.equal(calculateFormation(context,{},true).retail.shop.compatible,false);
assert.deepEqual(assumptions(null),assumptions({}));
console.log('Landed-cost fixtures passed for purity, weight, validation, customs eligibility, tax, comparisons, sensitivity, attribution, privacy and legacy settings.');
