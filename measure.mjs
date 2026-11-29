import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';

const debug = process.env.CHROME_DEBUG || 'http://127.0.0.1:9222';
const sites = { CSR:process.env.LAB_CSR || 'http://127.0.0.1:4173/', SSR:process.env.LAB_SSR || 'http://127.0.0.1:3000/', SSG:process.env.LAB_SSG || 'http://127.0.0.1:8080/' };
const output = new URL('./evidence/', import.meta.url);
await mkdir(output, {recursive:true});

async function connect() {
  const target = await fetch(debug + '/json/new?about:blank', {method:'PUT'}).then(response => response.json());
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((ready, reject) => {
    socket.addEventListener('open', ready, {once:true});
    socket.addEventListener('error', reject, {once:true});
  });
  let id = 0;
  const pending = new Map();
  socket.addEventListener('message', ({data}) => {
    const message = JSON.parse(data);
    const request = pending.get(message.id);
    if (request) {
      pending.delete(message.id);
      if (message.error) request.reject(new Error(message.error.message));
      else request.ready(message.result);
    }
  });
  async function close() {
    socket.close();
    await fetch(debug + '/json/close/' + target.id);
  }
  function call(method, params = {}) {
    return new Promise((ready, reject) => {
      pending.set(++id, {ready, reject});
      socket.send(JSON.stringify({id, method, params}));
    });
  }
  return {call, close};
}

async function capture(mode, url) {
  const {call, close} = await connect();
  try {
    await call('Page.enable');
    await call('Network.enable');
    await call('Network.setCacheDisabled', {cacheDisabled:true});
    await call('Emulation.setDeviceMetricsOverride', {width:1100,height:940,deviceScaleFactor:1,mobile:false});
    await call('Page.addScriptToEvaluateOnNewDocument', {source:`
      window.lastLcp = null;
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) window.lastLcp = entry.startTime;
      }).observe({type:'largest-contentful-paint', buffered:true});
    `});
    await call('Page.navigate', {url});
    let result;
    for (let i = 0; i < 30; i++) {
      await new Promise(resolve => setTimeout(resolve, 100));
      const {result: value} = await call('Runtime.evaluate', {returnByValue:true, expression:`({
        fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        lcp:window.lastLcp,
        articles:document.querySelectorAll('article').length,
        requests:performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname)
      })`});
      result = value.value;
      if (result?.fcp && result?.lcp && result.articles === 10) break;
    }
    assert.equal(result.articles, 10);
    assert.ok(result.fcp && result.lcp);
    const {data} = await call('Page.captureScreenshot', {format:'png'});
    await writeFile(new URL(mode.toLowerCase() + '.png', output), Buffer.from(data,'base64'));
    return result;
  } finally {
    await close();
  }
}
const results = {};
for (const [mode,url] of Object.entries(sites)) {
  const response = await fetch(url);
  assert.equal(response.status, 200);
  const bytes = Buffer.from(await response.arrayBuffer());
  const html = bytes.toString('utf8');
  const hasBody = html.includes('这是第 1 篇文章的正文内容。');
  assert.equal(hasBody, mode !== 'CSR');
  await new Promise(resolve => setTimeout(resolve, 30));
  const nextHtml = await fetch(url).then(response => response.text());
  assert.equal(html === nextHtml, mode !== 'SSR');
  const runs = [];
  for (let i = 0; i < 5; i++) runs.push(await capture(mode, url));
  results[mode] = {htmlBytes:bytes.length, sourceHasBody:hasBody, sameHtmlOnRepeat:html === nextHtml,runs};
}
await writeFile(new URL('metrics.json',output), JSON.stringify(results,null,2) + '\n');
console.log(JSON.stringify(results,null,2));
