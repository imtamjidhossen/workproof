import {readFileSync} from 'node:fs';
import {makeHandler} from '../src/api.js';
import {localDB} from '../scripts/db.mjs';

// Vercel serverless entry point. The same handler and assets run locally
// (scripts/local.mjs) and on the hosted Worker; only the database differs:
// here SQLite lives in /tmp, so demo sessions persist while the function
// instance is warm and reset on cold start. Demo data is synthetic.
// vercel.json rewrites every path here with the original path in __path,
// because Vercel file routing does not reach nested /api/* routes.
const files={'/index.html':'text/html; charset=utf-8','/docs.html':'text/html; charset=utf-8','/app.js':'text/javascript; charset=utf-8','/audit.js':'text/javascript; charset=utf-8','/style.css':'text/css; charset=utf-8'};
const assets=Object.fromEntries(Object.entries(files).map(([path,type])=>[path,{type,body:readFileSync(new URL('../public'+path,import.meta.url),'utf8')}]));
let DB;
function db(){if(!DB)DB=localDB(process.env.DATABASE_PATH||'/tmp/workproof.sqlite');return DB}
const handle=makeHandler(assets);
export default {async fetch(request){
  const url=new URL(request.url);
  const original=url.searchParams.get('__path');
  if(original){url.pathname=original;url.searchParams.delete('__path');request=new Request(url,request);}
  return handle(request,{DB:db()});
}};
