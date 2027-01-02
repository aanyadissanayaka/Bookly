import {withDatabase} from '../cloud/postgres.mjs';
import {createHandler} from '../cloud/server.mjs';

// Vercel invokes this handler without starting a persistent HTTP listener.
export default async function handler(req,res) {
  try { await withDatabase(db=>createHandler(db)(req,res)); }
  catch(e) {
    console.error('Bookly database request failed',e.code||e.name);
    if(!res.headersSent) {
      res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});
      res.end(JSON.stringify({error:'Database temporarily unavailable.'}));
    } else res.end();
  }
}
