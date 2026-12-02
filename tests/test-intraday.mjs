import assert from 'node:assert/strict';
import {intradayChecks} from './intraday-checks.mjs';
for(const [name,pass] of Object.entries(intradayChecks())) {
  assert.equal(pass,true,name);
  console.log('PASS',name);
}
