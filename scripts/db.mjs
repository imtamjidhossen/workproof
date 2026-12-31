import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
export function localDB(path=':memory:'){
 const db=new DatabaseSync(path);db.exec('PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS _local_migrations(name TEXT PRIMARY KEY);');
 for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(x=>x.endsWith('.sql')).sort()){if(!db.prepare('SELECT 1 FROM _local_migrations WHERE name=?').get(file)){db.exec('BEGIN');try{db.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'));db.prepare('INSERT INTO _local_migrations VALUES(?)').run(file);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}}
 function statement(sql,args=[]){return {bind(...a){return statement(sql,a)},async first(){return db.prepare(sql).get(...args)??null},async all(){return {results:db.prepare(sql).all(...args)}},async run(){return {meta:{changes:db.prepare(sql).run(...args).changes}}},_exec(){return db.prepare(sql).run(...args)}}}
 return {prepare:statement,async batch(stmts){db.exec('BEGIN');try{const output=stmts.map(s=>s._exec());db.exec('COMMIT');return output}catch(e){db.exec('ROLLBACK');throw e}},close(){db.close()}}
}
