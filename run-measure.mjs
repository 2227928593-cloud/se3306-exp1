import {spawn} from 'node:child_process';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const profile = await mkdtemp(join(tmpdir(),'lab-chrome-'));
const processes = [];
const launch = (exe,args,cwd) => {
  const child = spawn(exe,args,{cwd,stdio:'inherit',windowsHide:true});
  child.on('error', error => console.error(error));
  processes.push(child);
  return child;
};
async function wait(url) {
  for (let attempt=0; attempt<40; attempt++) {
    try { if ((await fetch(url,{signal:AbortSignal.timeout(500)})).ok) return; }
    catch {}
    await new Promise(resolve => setTimeout(resolve,200));
  }
  throw new Error('服务未就绪 ' + url);
}
try {
  const debug = 'http://127.0.0.1:9325';
  process.env.CHROME_DEBUG = debug;
  process.env.PORT = '9300';
  process.env.LAB_CSR = 'http://127.0.0.1:9317/';
  process.env.LAB_SSR = 'http://127.0.0.1:9300/';
  process.env.LAB_SSG = 'http://127.0.0.1:9380/';
  launch(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=9325','--user-data-dir='+profile,'--no-first-run','about:blank']);
  launch(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','9317','--strictPort'],'lab1-csr');
  launch(process.execPath,['server.js'],'lab1-ssr');
  launch('python',['-m','http.server','9380','--bind','127.0.0.1','-d','dist'],'lab1-ssg');
  await Promise.all([debug+'/json/version',process.env.LAB_CSR,process.env.LAB_SSR,process.env.LAB_SSG].map(wait));
  console.log(await fetch(debug+'/json/version').then(response=>response.json()));
  await import('./measure.mjs');
} finally {
  for (const child of processes) child.kill();
  await rm(profile,{recursive:true,force:true,maxRetries:3}).catch(()=>{});
}
