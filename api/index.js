import {readFileSync} from 'node:fs';
import {makeHandler} from '../src/api.js';
import {localDB} from '../scripts/db.mjs';
import {openRemoteDB,storageMode} from '../scripts/remote-db.mjs';

const files={'/index.html':'text/html; charset=utf-8','/docs.html':'text/html; charset=utf-8','/app.js':'text/javascript; charset=utf-8','/audit.js':'text/javascript; charset=utf-8','/view-state.js':'text/javascript; charset=utf-8','/style.css':'text/css; charset=utf-8'};
const assets=Object.fromEntries(Object.entries(files).map(([path,type])=>[path,{type,body:readFileSync(new URL('../public'+path,import.meta.url),'utf8')}]));
const handle=makeHandler(assets);
let dbPromise;
function db(mode){
 if(!dbPromise){
  dbPromise=Promise.resolve().then(()=>mode==='persistent'?openRemoteDB(process.env):localDB(process.env.DATABASE_PATH||'/tmp/workproof.sqlite')).catch(error=>{
   // Retry on a later request, never silently downgrade a configured DB.
   dbPromise=undefined;throw error;
  });
 }
 return dbPromise;
}
export default {async fetch(request){
 const url=new URL(request.url);
 const original=url.searchParams.get('__path');
 if(original){url.pathname=original;url.searchParams.delete('__path');request=new Request(url,request);}
 // Static pages remain available even when the database is unavailable.
 if(!url.pathname.startsWith('/api/'))return handle(request,{});
 try{
  const mode=storageMode(process.env);
  return await handle(request,{DB:await db(mode),STORAGE_MODE:mode,BUILD_COMMIT:process.env.VERCEL_GIT_COMMIT_SHA});
 }catch{
  return Response.json({error:'Database unavailable. Check server configuration and retry.'},{status:503,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }
}};
