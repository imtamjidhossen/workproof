import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createClient} from '@libsql/client';
import {openRemoteDB,storageMode,migrationStatements} from '../scripts/remote-db.mjs';
import {makeHandler} from '../src/api.js';
const env={TURSO_DATABASE_URL:'libsql://example.invalid',TURSO_AUTH_TOKEN:'synthetic-test-token'};
test('storage selection does not silently downgrade an incomplete remote configuration',()=>{
 assert.equal(storageMode({}),'ephemeral-demo');assert.equal(storageMode(env),'persistent');
 assert.throws(()=>storageMode({TURSO_DATABASE_URL:env.TURSO_DATABASE_URL}),/Incomplete/);
 assert.throws(()=>storageMode({TURSO_AUTH_TOKEN:env.TURSO_AUTH_TOKEN}),/Incomplete/);
 assert(migrationStatements().every(s=>/^CREATE (TABLE|INDEX) IF NOT EXISTS/i.test(s)));
});
test('libSQL SDK adapter with separate client instances: migrations, transactions, durable file and API isolation',async()=>{
 // Real SDK using local libSQL file transport. This tests adapter/database
 // semantics without live credentials, not a claim of remote deployment.
 const dir=mkdtempSync(join(tmpdir(),'wp-libsql-')),file=pathToFileURL(join(dir,'db.sqlite')).href;
 let first,second;
 const factory=({url,authToken})=>{assert.equal(url,'https://example.invalid');assert.equal(authToken,env.TURSO_AUTH_TOKEN);return createClient({url:file})};
 try{
  first=await openRemoteDB(env,{clientFactory:factory});
  const handler=makeHandler({});
  const request=async(DB,path,method='GET',data,cookie)=>{const headers={};if(data!==undefined)headers['Content-Type']='application/json';if(cookie)headers.Cookie=cookie;const res=await handler(new Request('https://example.invalid'+path,{method,headers,body:data===undefined?undefined:JSON.stringify(data)}),{DB,STORAGE_MODE:'persistent',BUILD_COMMIT:'test-commit'});return {status:res.status,body:await res.json(),cookie:res.headers.get('Set-Cookie')?.split(';')[0]}};
  assert.deepEqual((await request(first,'/api/health')).body,{status:'ok',database:true,storage:'persistent',commit:'test-commit'});
  const created=await request(first,'/api/session','POST',{});assert.equal(created.status,201);
  const cookie=created.cookie,workflows=await request(first,'/api/workflows','GET',undefined,cookie),id=workflows.body.workflows[0].id;
  assert.equal((await request(first,'/api/workflows/'+id+'/test','POST',{scenario:'keyboard'},cookie)).body.result.stats.blocked,3);
  first.close();first=null;
  second=await openRemoteDB(env,{clientFactory:factory});
  const saved=await request(second,'/api/workflows/'+id,'GET',undefined,cookie);
  assert.equal(saved.status,200);assert.equal(saved.body.executions.length,1);
  assert.equal((await request(second,'/api/workflows/'+id,'GET')).status,401);
  const pre=await second.prepare('SELECT COUNT(*) AS n FROM sessions').first();
  await assert.rejects(second.batch([second.prepare('INSERT INTO sessions VALUES(?,?,?)').bind('transaction-test','x','x'),second.prepare('INSERT INTO sessions VALUES(?,?,?)').bind('transaction-test','y','y')]));
  assert.equal((await second.prepare('SELECT COUNT(*) AS n FROM sessions').first()).n,pre.n);
 }finally{first?.close();second?.close();rmSync(dir,{recursive:true,force:true})}
});
test('remote initialization failure is reported without creating a local fallback',async()=>{
 let closed=false;await assert.rejects(openRemoteDB(env,{clientFactory:()=>({async batch(){throw Error('remote unavailable')},close(){closed=true}})}),/remote unavailable/);assert.equal(closed,true);
});
