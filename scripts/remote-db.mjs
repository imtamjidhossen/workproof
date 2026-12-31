import {readFileSync,readdirSync} from 'node:fs';
import {createClient} from '@libsql/client/web';

// Map the libSQL SDK to the same asynchronous interface as SQLite and D1.
// All values remain bound parameters. SDK write batches are transactional.
export function remoteAdapter(client){
 function statement(sql,args=[]){
  const query={sql,args};
  return {
   bind(...values){return statement(sql,values)},
   async first(){return (await client.execute(query)).rows[0]??null},
   async all(){return {results:(await client.execute(query)).rows}},
   async run(){return {meta:{changes:(await client.execute(query)).rowsAffected}}},
   _query:query
  };
 }
 return {prepare:statement,async batch(stmts){return client.batch(stmts.map(s=>s._query),'write')},close(){client.close()}};
}

// These are initial, additive CREATE-only migrations. IF NOT EXISTS makes
// simultaneous cold starts safe without changing the local/D1 SQL files.
export function migrationStatements(){
 return readdirSync(new URL('../drizzle/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort().flatMap(file=>
  readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8')
   .split('--> statement-breakpoint').map(sql=>sql.trim()).filter(Boolean)
   .map(sql=>{
    if(!/^CREATE (TABLE|INDEX)\b/i.test(sql))throw Error('Remote schema migration needs explicit upgrade logic.');
    return sql.replace(/^CREATE (TABLE|INDEX)\b/i,'CREATE $1 IF NOT EXISTS');
   }));
}
export function storageMode(env){
 const url=env.TURSO_DATABASE_URL?.trim(),token=env.TURSO_AUTH_TOKEN?.trim();
 if(Boolean(url)!==Boolean(token))throw Error('Incomplete remote database configuration.');
 return url?'persistent':'ephemeral-demo';
}
export async function openRemoteDB(env,{clientFactory=createClient}={}){
 if(storageMode(env)!=='persistent')throw Error('Remote database credentials are missing.');
 const url=new URL(env.TURSO_DATABASE_URL.trim());
 // Force encrypted HTTPS transport, never place tokens in a browser bundle.
 if(!['libsql:','https:'].includes(url.protocol)||url.username||url.password||url.search||url.hash)throw Error('Invalid remote database URL.');
 const client=clientFactory({url:url.href.replace(/^libsql:/,'https:'),authToken:env.TURSO_AUTH_TOKEN.trim()});
 try {
  await client.batch(migrationStatements().map(sql=>({sql,args:[]})),'write');
  await client.execute('SELECT 1 AS ok');
  return remoteAdapter(client);
 } catch(error){client.close();throw error}
}
