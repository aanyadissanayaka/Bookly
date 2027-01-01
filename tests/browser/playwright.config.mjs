// ══════════ PLAYWRIGHT CONFIGURATION / වෙනම temporary database එකක් ══════════
import { defineConfig } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
const port=Number(process.env.BOOKLY_TEST_PORT||4177);
const baseURL='http://127.0.0.1:'+port;
const channel=process.env.BOOKLY_BROWSER_CHANNEL||(process.platform==='win32'?'msedge':undefined);
const db=join(mkdtempSync(join(tmpdir(),'bookly-playwright-')),'bookly.sqlite');
export default defineConfig({
  testDir:'.',testMatch:'*.spec.mjs',workers:1,timeout:45000,
  reporter:[['list'],['html',{open:'never'}]],
  use:{baseURL,headless:true,channel,screenshot:'only-on-failure',trace:'retain-on-failure'},
  webServer:{command:'node backend/server.mjs',cwd:resolve(import.meta.dirname,'../..'),url:baseURL+'/api/health',reuseExistingServer:false,timeout:20000,env:{...process.env,PORT:String(port),BOOKLY_HOST:'127.0.0.1',BOOKLY_DB:db}}
});
