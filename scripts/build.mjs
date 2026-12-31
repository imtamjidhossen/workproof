import {readFileSync,writeFileSync,mkdirSync,cpSync,rmSync} from 'node:fs';
const file=(p)=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const files={'/index.html':'text/html; charset=utf-8','/docs.html':'text/html; charset=utf-8','/app.js':'text/javascript; charset=utf-8','/audit.js':'text/javascript; charset=utf-8','/view-state.js':'text/javascript; charset=utf-8','/style.css':'text/css; charset=utf-8'};
const assets=Object.fromEntries(Object.entries(files).map(([path,type])=>[path,{type,body:file('public'+path)}]));
rmSync('dist',{recursive:true,force:true});mkdirSync('dist/server',{recursive:true});mkdirSync('dist/.openai',{recursive:true});
const engine=file('src/engine.js').replace(/\bexport /g,'');const api=file('src/api.js').replace(/^import .*\n/,'').replace(/\bexport /g,'');
writeFileSync('dist/server/index.js',engine+'\n'+api+'\nconst ASSETS='+JSON.stringify(assets)+';\nexport default {fetch:makeHandler(ASSETS)};\n');
cpSync('.openai/hosting.json','dist/.openai/hosting.json');cpSync('drizzle','dist/.openai/drizzle',{recursive:true});console.log('WorkProof Worker bundle generated.');
