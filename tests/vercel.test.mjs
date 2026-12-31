import {test} from 'node:test';
import assert from 'node:assert/strict';
test('Vercel entrypoint serves assets, rewrites API routes, exposes temporary storage and commits, and reports invalid remote config',async()=>{
 const keys=['DATABASE_PATH','TURSO_DATABASE_URL','TURSO_AUTH_TOKEN','VERCEL_GIT_COMMIT_SHA'];
 const prior=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 try{
  process.env.DATABASE_PATH=':memory:';
  delete process.env.TURSO_DATABASE_URL;delete process.env.TURSO_AUTH_TOKEN;
  process.env.VERCEL_GIT_COMMIT_SHA='synthetic-test-sha';
  const {default:app}=await import('../api/index.js?temporary');
  const call=async(path,method='GET',data,cookie)=>{const headers={};if(data!==undefined)headers['Content-Type']='application/json';if(cookie)headers.Cookie=cookie;return app.fetch(new Request('https://example.test/api?__path='+encodeURIComponent(path),{method,headers,body:data===undefined?undefined:JSON.stringify(data)}))};
  assert.match(await (await call('/')).text(),/WorkProof/);
  assert.match(await (await call('/view-state.js')).text(),/selectEvidence/);
  const health=await (await call('/api/health')).json();
  assert.deepEqual(health,{status:'ok',database:true,storage:'ephemeral-demo',commit:'synthetic-test-sha'});
  const session=await call('/api/session','POST',{});
  assert.equal(session.status,201);assert.equal((await session.json()).storage,'ephemeral-demo');
  const cookie=session.headers.get('Set-Cookie').split(';')[0];
  assert.equal((await (await call('/api/workflows','GET',undefined,cookie)).json()).workflows.length,1);
  process.env.TURSO_DATABASE_URL='libsql://example.invalid'; // token deliberately absent
  const {default:misconfigured}=await import('../api/index.js?misconfigured');
  const failed=await misconfigured.fetch(new Request('https://example.test/api/health'));
  assert.equal(failed.status,503);
  assert.equal((await misconfigured.fetch(new Request('https://example.test/docs'))).status,200);
 }finally{for(const k of keys)if(prior[k]===undefined)delete process.env[k];else process.env[k]=prior[k];}
});
