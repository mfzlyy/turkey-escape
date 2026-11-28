// Takes the entry's screenshots in desktop Chrome, unedited: for each shots.json entry it opens
// the served game at that query in a 1280x720 window, waits for the page to set
// window.__shotReady, and saves Chrome's own capture of the page (JPEG or PNG by file name).
// Node 22, standard library only.
//   node tools/capture.mjs --base http://localhost:8080/ --shots shots.json --out screenshots
//   node tools/capture.mjs --url http://localhost:8099/tools/artboard.html --file /tmp/art.png
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const option = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  return index === -1 ? fallback : args[index + 1];
};
const chromePath = option('chrome', process.env.CHROME ?? 'google-chrome');
const port = Number(option('port', 9333));
const quality = Number(option('quality', 88));

const jobs = [];
if (option('url')) jobs.push({ url: option('url'), file: option('file', 'capture.png') });
else {
  const base = option('base', 'http://localhost:8080/');
  const out = option('out', 'screenshots');
  for (const shot of JSON.parse(readFileSync(option('shots', 'shots.json'), 'utf8'))) jobs.push({ url: base + shot.query, file: join(out, shot.name) });
}

const profile = mkdtempSync(join(tmpdir(), 'capture-'));
const chrome = spawn(chromePath, [
  '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--window-size=1280,720',
  '--hide-scrollbars', '--mute-audio', '--no-first-run', '--no-default-browser-check', '--force-device-scale-factor=1', 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function target() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((entry) => entry.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(100);
  }
  throw new Error('Chrome did not start');
}

const socket = new WebSocket(await target());
await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));
let nextId = 0;
const waiting = new Map();
const logs = [];
socket.addEventListener('message', (message) => {
  const data = JSON.parse(message.data);
  if (data.id && waiting.has(data.id)) {
    waiting.get(data.id)(data);
    waiting.delete(data.id);
  } else if (data.method === 'Runtime.exceptionThrown') logs.push(`exception: ${data.params.exceptionDetails.exception?.description ?? data.params.exceptionDetails.text}`);
  else if (data.method === 'Runtime.consoleAPICalled') logs.push(`console.${data.params.type}: ${data.params.args.map((a) => a.value ?? a.description).join(' ')}`);
});
const send = (method, params = {}) => new Promise((resolve) => {
  nextId += 1;
  waiting.set(nextId, resolve);
  socket.send(JSON.stringify({ id: nextId, method, params }));
});

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (const job of jobs) {
  await send('Page.navigate', { url: job.url });
  let ready = false;
  for (let i = 0; i < 150 && !ready; i += 1) {
    await sleep(100);
    const answer = await send('Runtime.evaluate', { expression: 'window.__shotReady === true', returnByValue: true });
    ready = answer.result?.result?.value === true;
  }
  const format = /\.jpe?g$/i.test(job.file) ? 'jpeg' : 'png';
  const shot = await send('Page.captureScreenshot', format === 'jpeg' ? { format, quality } : { format });
  const bytes = Buffer.from(shot.result.data, 'base64');
  writeFileSync(job.file, bytes);
  console.log(`${job.file}: ${bytes.length} bytes${ready ? '' : ' (never ready)'}`);
}
for (const line of logs) console.log(line);
socket.close();
chrome.kill();
