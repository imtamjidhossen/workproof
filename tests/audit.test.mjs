import test from 'node:test';
import assert from 'node:assert/strict';
import {parseColor,composite,contrastRatio,contrastThreshold,classifyContrast,inspectDocument} from '../public/audit.js';
test('parse CSS colors and alpha accurately',()=>{
 assert.deepEqual(parseColor('#fff'),[255,255,255,1]);
 assert.deepEqual(parseColor('rgba(12, 34, 56, 0.5)'),[12,34,56,.5]);
 assert.deepEqual(parseColor('rgb(0 0 0 / 20%)'),[0,0,0,.2]);
 assert.equal(parseColor('lab(50 0 0)'),null);
});
test('black and white produce 21:1 contrast, identical colors produce 1:1',()=>{
 assert.equal(contrastRatio([0,0,0,1],[255,255,255,1]),21);
 assert.equal(contrastRatio([12,34,56,1],[12,34,56,1]),1);
});
test('alpha compositing over opaque background is correct',()=>{
 assert.deepEqual(composite([0,0,0,.5],[255,255,255,1]),[127.5,127.5,127.5,1]);
 assert.equal(classifyContrast([0,0,0,.5],[255,255,255,1],16,400).status,'FAIL');
});
test('large text threshold applies only at appropriate font size and weight',()=>{
 assert.equal(contrastThreshold(16,400),4.5);
 assert.equal(contrastThreshold(18,700),4.5);
 assert.equal(contrastThreshold(19,700),3);
 assert.equal(contrastThreshold(24,400),3);
});
test('gray text is measured differently for normal and large text',()=>{
 const color=[140,140,140,1],bg=[255,255,255,1];
 assert.equal(classifyContrast(color,bg,16,400).status,'FAIL');
 assert.equal(classifyContrast(color,bg,24,400).status,'PASS');
 assert.equal(classifyContrast(color,[255,255,255,.5],16,400),null);
});
test('empty document records missing language/title and manual review without invented pass',()=>{
 const root={querySelectorAll:()=>[]};
 const result=inspectDocument(root);
 assert.equal(result.stats.fail,2);
 assert.ok(result.checks.some(x=>x.rule==='contrast'&&x.status==='REVIEW'));
 assert.ok(result.checks.some(x=>x.rule==='main'&&x.status==='REVIEW'));
});
test('element limits reject oversized audits',()=>{
 assert.throws(()=>inspectDocument({querySelectorAll:()=>[{},{}]},{maxElements:1}),/limited/);
});
