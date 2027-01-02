// PostgreSQL-specific SQL translation for the existing Bookly query vocabulary.
// Only server-owned identifiers and SQL are used. User values remain parameters.
const tables = 'users auth_sessions preferences books reading_sessions journal goals tasks study_sessions loans posts blocks reports comments files reactions follows saved_posts reading_space earned_rewards notifications'.split(' ');
const identities = new Set('users books reading_sessions journal goals tasks study_sessions loans posts reports comments files notifications'.split(' '));
export function postgresSql(sql, mode = 'all') {
  const ignore = /^INSERT OR IGNORE INTO /i.test(sql);
  const inserted = sql.match(/^INSERT(?: OR IGNORE)? INTO (\w+)/i)?.[1];
  let text = sql.replace(/^INSERT OR IGNORE INTO /i, 'INSERT INTO ');
  const tablePattern = new RegExp('\\b(FROM|JOIN|INTO|UPDATE) (' + tables.join('|') + ')\\b','gi');
  text = text.replace(tablePattern, (_, keyword, table) => keyword + ' bookly.' + table);
  text = text.replace(/\bCURRENT_TIMESTAMP\b/g,"to_char(CURRENT_TIMESTAMP AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')");
  let n = 0;
  text = text.replace(/\?/g, () => '$' + (++n));
  if (ignore) text += ' ON CONFLICT DO NOTHING';
  if (mode === 'run' && identities.has(inserted)) text += ' RETURNING id';
  return text;
}
export function adapter(client) {
  function prepare(sql) {
    return {
      async all(...params) { return (await client.query(postgresSql(sql), params)).rows; },
      async get(...params) { return (await client.query(postgresSql(sql), params)).rows[0]; },
      async run(...params) {
        const result = await client.query(postgresSql(sql,'run'), params);
        return {changes:result.rowCount,lastInsertRowid:result.rows[0]?.id};
      }
    };
  }
  return {prepare,exec:sql=>client.query(sql)};
}
let pool;
// Connect using the private server environment only, with certificate validation.
// Standard pg root certificates can be supplemented using PG_CA_CERT if needed.
export async function withDatabase(fn) {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not configured');
  if (!pool) {
    const {default: pg} = await import('pg');
    pg.types.setTypeParser(20, value => {
      const number=Number(value);
      if(!Number.isSafeInteger(number))throw new Error('Integer exceeds safe range');
      return number;
    });
    // SSL parameters in the URI can override pg's explicit SSL options.
    const url = new URL(process.env.DATABASE_URL);
    for(const key of ['sslmode','sslcert','sslkey','sslrootcert','ssl'])url.searchParams.delete(key);
    pool = new pg.Pool({connectionString:url.toString(),ssl:{rejectUnauthorized:true,...(process.env.PG_CA_CERT?{ca:process.env.PG_CA_CERT}:{})},max:2,connectionTimeoutMillis:10000,idleTimeoutMillis:10000,allowExitOnIdle:true});
    pool.on('error',e=>console.error('Database pool error',e.code||e.name));
  }
  const client=await pool.connect();
  try {return await fn(adapter(client));}
  finally {client.release();}
}
