import fs from 'node:fs';
import assert from 'node:assert/strict';
const {forecast}=await import('data:text/javascript;base64,'+Buffer.from(fs.readFileSync(new URL('../js/prediction.js',import.meta.url))).toString('base64'));
const d=JSON.parse(fs.readFileSync(process.argv[2]));
for(const [name,s] of Object.entries(d.series)){const result=[1,3,7,30].map(h=>forecast(s.rows,h));if(s.rows.length<30)assert(result.every(x=>x===null));else for(const r of result){assert(Number.isFinite(r.value));assert(r.low<=r.high);assert(r.validation>=8);assert(r.n>=8);}console.log(name,result.map(r=>r?{model:r.model,error:r.mae,baseline:r.baseline}:null));}
