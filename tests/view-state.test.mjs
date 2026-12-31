import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectEvidence,selectedRegression} from '../public/view-state.js';
const earlier={version:2,scenario:'keyboard',results:{stats:{pass:7}}};
const other={version:3,scenario:'text',results:{stats:{pass:7}}};
const reg={baseline:2,target:3,scenario:'keyboard',result:{after:{stats:{pass:3,fail:1,blocked:3}}}};
const detail={workflow:{current_version:3},executions:[other,earlier],regressions:[reg]};
test('historical PASS never represents current version or another scenario',()=>{
 const e=selectEvidence(detail,'keyboard');
 assert.equal(e.current,null);assert.equal(e.previous,earlier);
 assert.equal(e.regression,reg);assert.equal(e.regression.result.after.stats.blocked,3);
 assert.equal(selectEvidence(detail,'text').current,other);
 assert.equal(selectEvidence(detail,'text').regression,null);
});
test('current standalone test preferred and baseline-specific regression selected',()=>{
 const current={version:3,scenario:'keyboard',results:{stats:{pass:3,fail:1}}};
 const d={...detail,executions:[current,...detail.executions]};
 assert.equal(selectEvidence(d,'keyboard').current,current);
 assert.equal(selectedRegression(d,'keyboard',2),reg);
 assert.equal(selectedRegression(d,'keyboard',1),null);
 assert.equal(selectedRegression(d,'text',2),null);
});
