// ══════════ 01. ADDITIVE SCHEMA MIGRATIONS / Existing accounts and reading data are preserved ══════════
export function migrate(db) {
 const columns = {
  users: {avatar:"TEXT NOT NULL DEFAULT ''",bio:"TEXT NOT NULL DEFAULT ''"},
  books: {pdf_file:"INTEGER",cover_file:"INTEGER",bookmark:"INTEGER NOT NULL DEFAULT 1"},
  journal: {sticker:"TEXT NOT NULL DEFAULT ''",color:"TEXT NOT NULL DEFAULT 'plain'",image_file:"INTEGER"},
  tasks: {priority:"TEXT NOT NULL DEFAULT 'Normal'"},
  preferences: {focus_minutes:"INTEGER NOT NULL DEFAULT 25",break_minutes:"INTEGER NOT NULL DEFAULT 5",budget:"REAL NOT NULL DEFAULT 0"},
  posts: {spoiler:"INTEGER NOT NULL DEFAULT 0",image_file:"INTEGER",book_tag:"TEXT NOT NULL DEFAULT ''",edited:"TEXT NOT NULL DEFAULT ''"},
  comments: {parent_id:'INTEGER REFERENCES comments(id) ON DELETE SET NULL',edited:"TEXT NOT NULL DEFAULT ''"}
 };
 db.exec('BEGIN');
 try {
  db.exec('CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY,user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,content TEXT NOT NULL,day TEXT NOT NULL)');
  for(const [table,fields] of Object.entries(columns)){
   const existing=new Set(db.prepare('PRAGMA table_info('+table+')').all().map(x=>x.name));
   for(const [name,type] of Object.entries(fields))if(!existing.has(name))db.exec('ALTER TABLE '+table+' ADD COLUMN '+name+' '+type);
  }
  db.exec(`
   CREATE TABLE IF NOT EXISTS files(id INTEGER PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL,name TEXT NOT NULL,mime TEXT NOT NULL,data BLOB NOT NULL);
   CREATE TABLE IF NOT EXISTS reactions(user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,emoji TEXT NOT NULL,PRIMARY KEY(user_id,post_id));
   CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY,user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,content TEXT NOT NULL,day TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS follows(user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,reader_id INTEGER REFERENCES users(id) ON DELETE CASCADE,PRIMARY KEY(user_id,reader_id));
   CREATE TABLE IF NOT EXISTS saved_posts(user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,PRIMARY KEY(user_id,post_id));
   -- Reading space and notification history are additive: existing rows and IDs are untouched.
   CREATE TABLE IF NOT EXISTS reading_space(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL DEFAULT 'chick',name TEXT NOT NULL DEFAULT 'Pip',personality TEXT NOT NULL DEFAULT 'encouraging',accessory TEXT NOT NULL DEFAULT 'bow',animate INTEGER NOT NULL DEFAULT 1,messages INTEGER NOT NULL DEFAULT 1,visible INTEGER NOT NULL DEFAULT 1,layout TEXT NOT NULL DEFAULT '[]',notifications TEXT NOT NULL DEFAULT '{}');
   CREATE TABLE IF NOT EXISTS earned_rewards(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,reward TEXT NOT NULL,earned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(user_id,reward));
   CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY AUTOINCREMENT,user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,kind TEXT NOT NULL,event_key TEXT NOT NULL,actor_id INTEGER REFERENCES users(id) ON DELETE CASCADE,post_id INTEGER REFERENCES posts(id) ON DELETE CASCADE,comment_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,resource_id INTEGER,message TEXT NOT NULL DEFAULT '',created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,read_at TEXT,UNIQUE(user_id,event_key));
   CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id,id DESC);

  `);
  db.exec('COMMIT');
 }catch(error){db.exec('ROLLBACK');throw error;}
}
