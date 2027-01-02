import {test} from 'node:test';
import assert from 'node:assert/strict';
import {postgresSql,adapter} from '../postgres.mjs';
test('Schema-qualified, parameterized reads and joins',()=>{
 assert.equal(postgresSql('SELECT u.* FROM users u JOIN auth_sessions s ON u.id=s.user_id WHERE s.token=? AND s.expires>?'),'SELECT u.* FROM bookly.users u JOIN bookly.auth_sessions s ON u.id=s.user_id WHERE s.token=$1 AND s.expires>$2');
});
test('Identity and quoted reserved identifiers',()=>{
 assert.equal(postgresSql('INSERT INTO goals(user_id,"end") VALUES (?,?)','run'),'INSERT INTO bookly.goals(user_id,"end") VALUES ($1,$2) RETURNING id');
});
test('Ignore conflict preserves row count and natural key',()=>{
 assert.equal(postgresSql('INSERT OR IGNORE INTO follows VALUES(?,?)','run'),'INSERT INTO bookly.follows VALUES($1,$2) ON CONFLICT DO NOTHING');
});
test('Conflict target and data remain untouched',()=>{
 assert.equal(postgresSql('INSERT INTO reactions VALUES(?,?,?) ON CONFLICT(user_id,post_id) DO UPDATE SET emoji=excluded.emoji','run'),'INSERT INTO bookly.reactions VALUES($1,$2,$3) ON CONFLICT(user_id,post_id) DO UPDATE SET emoji=excluded.emoji');
});
test('Parameter values sent separately',async()=>{
 let captured;
 const db=adapter({query:async(sql,params)=>{captured={sql,params};return {rows:[{id:5}],rowCount:1}}});
 const input="x' OR 1=1 --";
 assert.equal((await db.prepare('INSERT INTO users(name,email,password) VALUES(?,?,?)').run(input,'a','b')).lastInsertRowid,5);
 assert.equal(captured.params[0],input);assert.ok(!captured.sql.includes(input));
});
