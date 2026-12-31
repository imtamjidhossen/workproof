import {readFileSync} from 'node:fs';
import {makeHandler} from '../src/api.js';
import {localDB} from '../scripts/db.mjs';

// Vercel serverless entry point. The same handler and assets run locally
// (scripts/local.mjs) and on the hosted Worker; only the database differs:
// here SQLite lives in /tmp, so demo sessions persist while the function
// instance is warm and reset on cold start. Demo data is synthetic.
const files={'/index.html':'text/html; charset=utf-8','/docs.html':'text/html; charset=utf-8','/app.js':'text/javascript; charset=utf-8','/audit.js':'text/javascript; charset=utf-8','/style.css':'text/css; charset=utf-8'};
const assets=Object.fromEntries(Object.entries(files).map(([path,type])=>[path,{type,body:readFileSync(new URL('../public'+path,import.meta.url),'utf8')}]));
let DB;
function db(){if(!DB)DB=localDB(process.env.DATABASE_PATH||'/tmp/workproof.sqlite');return DB}
const handle=makeHandler(assets);
export default {async fetch(request){return handle(request,{DB:db()})}};
