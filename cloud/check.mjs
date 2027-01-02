import {randomUUID} from 'node:crypto';
import {withDatabase} from './postgres.mjs';

// Smoke test with a temporary transaction: no permanent test records.
try {
  await withDatabase(async db=>{
    const role=await db.prepare('SELECT current_user AS role').get();
    if(role.role!=='bookly_app')throw new Error('Use the dedicated bookly_app role, not the database administrator.');
    const tables=await db.prepare("SELECT count(*)::int AS count FROM information_schema.tables WHERE table_schema='bookly'").get();
    if(tables.count!==21)throw new Error('Expected 21 Bookly tables');
    await db.exec('BEGIN');
    try {
      const email='qa-'+randomUUID()+'@example.test';
      const {lastInsertRowid:id}=await db.prepare('INSERT INTO users(name,email,password) VALUES(?,?,?)').run('Temporary QA',email,'not-a-login-password');
      await db.prepare('INSERT INTO preferences(user_id) VALUES(?)').run(id);
      await db.prepare('INSERT INTO goals(user_id,title,metric,target,start,"end") VALUES(?,?,?,?,?,?)').run(id,'QA goal','Books',1,'2027-01-01','2027-01-31');
      const goal=await db.prepare('SELECT * FROM goals WHERE user_id=?').get(id);
      if(goal.title!=='QA goal')throw new Error('Read/write verification failed');
    } finally {await db.exec('ROLLBACK');}
    console.log('PASS: bookly_app role, 21 tables, INSERT/SELECT and rollback.');
  });
} catch(e) {
  console.error('Database check failed:',e.code||e.message);
  process.exitCode=1;
}
