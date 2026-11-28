// Breakpoint QA desktop app: window, job queue, monitors, tray, updates.
const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage, utilityProcess, Notification, Tray, Menu, nativeImage, clipboard } = require('electron');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const settingsLib = require('../engine/settings');
const history = require('../engine/history');
const { applyReview } = require('../engine/report');

const ROOT = path.join(__dirname, '..');
const ICON = path.join(ROOT, 'build', 'icon.png');
let win = null;
let tray = null;
let quitting = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

// ---------- Settings ----------
function settings() {
  return settingsLib.load();
}

function saveSettings(s) {
  settingsLib.save(s);
  return s;
}

async function apiKey(s) {
  const enc = (s || settings()).ai.apiKeyEnc;
  if (!enc) return '';
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return '';
    const r = await safeStorage.decryptStringAsync(Buffer.from(enc, 'base64'));
    if (r.shouldReEncrypt) {
      const fresh = settings();
      fresh.ai.apiKeyEnc = (await safeStorage.encryptStringAsync(r.result)).toString('base64');
      saveSettings(fresh);
    }
    return r.result;
  } catch (e) {
    return '';
  }
}

// What the window sees: everything except the stored key.
function publicSettings() {
  const s = settings();
  const out = JSON.parse(JSON.stringify(s));
  out.ai.hasKey = !!s.ai.apiKeyEnc;
  delete out.ai.apiKeyEnc;
  out.monitors = publicMonitors(s.monitors);
  return out;
}

// Monitors as the window sees them: whether a password is saved, never the password.
function publicMonitors(list) {
  return (list || []).map((m) => {
    const { passwordEnc, password, ...rest } = m;
    return Object.assign(rest, { hasPassword: !!passwordEnc });
  });
}

async function encryptSecret(text) {
  if (!(await safeStorage.isAsyncEncryptionAvailable())) throw new Error('This computer cannot store passwords securely, so the site password was not saved.');
  return (await safeStorage.encryptStringAsync(text)).toString('base64');
}

async function decryptSecret(enc) {
  if (!enc) return '';
  try {
    if (!(await safeStorage.isAsyncEncryptionAvailable())) return '';
    return (await safeStorage.decryptStringAsync(Buffer.from(enc, 'base64'))).result;
  } catch (e) {
    return '';
  }
}

const SAFE_KEYS = ['onboarded', 'reportsDir', 'activeBrandId', 'scan', 'browserChannel', 'app', 'viewports', 'webkitViewports'];

function applyLoginItem(s) {
  if (process.platform === 'linux') return;
  try {
    app.setLoginItemSettings({ openAtLogin: !!s.app.startAtLogin, args: ['--hidden'] });
  } catch (e) { /* not supported in dev on some platforms */ }
}

// ---------- Background tasks ----------
// Each task runs in its own utility process, which is killed when the task ends.
function runTask(task, args, onEvent) {
  let child;
  const promise = new Promise((resolve, reject) => {
    child = utilityProcess.fork(path.join(__dirname, 'worker.js'), [], { serviceName: 'Breakpoint QA ' + task, stdio: 'pipe' });
    let finished = false;
    child.on('message', (msg) => {
      if (msg.type === 'event' && onEvent) onEvent(msg.event);
      if (msg.type === 'done') {
        finished = true;
        resolve(msg.result);
        child.kill();
      }
      if (msg.type === 'error') {
        finished = true;
        const err = new Error(msg.message);
        err.code = msg.code;
        reject(err);
        child.kill();
      }
    });
    child.on('exit', (code) => {
      if (!finished) reject(Object.assign(new Error(code === 0 ? 'Task stopped.' : 'The background task stopped unexpectedly (code ' + code + ').'), { code: 'STOPPED' }));
    });
    if (child.stderr) child.stderr.on('data', (d) => console.error('[worker]', String(d).trim()));
    child.postMessage({ type: 'task', task, args });
  });
  return { promise, child: () => child };
}

// ---------- Job queue ----------
const jobs = [];
let active = null;

function send(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function jobView(j) {
  return {
    id: j.id, url: j.url, status: j.status, error: j.error || '', errorCode: j.errorCode || '', createdAt: j.createdAt,
    startedAt: j.startedAt || null, finishedAt: j.finishedAt || null, progress: j.progress, result: j.result || null,
    monitorId: j.monitorId || '', batchId: j.batchId || '', warnings: j.warnings || [], plan: j.plan || null, steps: j.steps || {}, dir: j.dir || ''
  };
}

function pushJobs() {
  send('jobs:update', jobs.slice(-60).map(jobView));
}

async function enqueue(spec) {
  const s = settings();
  const brand = settingsLib.brandById(s, spec.brandId || s.activeBrandId);
  const o = Object.assign({}, s.scan, spec.options || {});
  const job = {
    id: crypto.randomUUID(),
    url: spec.url,
    status: 'queued',
    createdAt: new Date().toISOString(),
    monitorId: spec.monitorId || '',
    batchId: spec.batchId || '',
    progress: { phase: 'queued', done: 0, total: 0, links: null },
    steps: {},
    warnings: [],
    args: {
      url: spec.url, reportsDir: s.reportsDir, password: spec.password || undefined, brand,
      baselineDir: spec.compare === 'auto' ? 'auto' : spec.compare || null, monitorId: spec.monitorId || '',
      ai: s.ai.enabled && s.ai.apiKeyEnc ? { enabled: true, model: s.ai.model, apiKey: await apiKey(s) } : null,
      options: {
        maxPages: o.maxPages, links: o.links, pdf: o.pdf, webkit: o.webkit, cookies: o.cookies, menu: o.menu, a11y: o.a11y,
        viewports: s.viewports, webkitViewports: s.webkitViewports, browserChannel: s.browserChannel
      }
    }
  };
  jobs.push(job);
  pushJobs();
  setImmediate(pump);
  return job.id;
}

function pump() {
  if (active) return;
  const job = jobs.find((j) => j.status === 'queued');
  if (!job) return;
  active = job;
  job.status = 'running';
  job.startedAt = new Date().toISOString();
  job.progress.phase = 'starting';
  pushJobs();
  const t = runTask('scan', job.args, (e) => onJobEvent(job, e));
  job.handle = t;
  t.promise.then((result) => {
    job.status = 'done';
    job.result = result;
    onJobFinished(job);
  }).catch((err) => {
    job.status = err.code === 'STOPPED' || job.cancelled ? 'cancelled' : 'failed';
    job.error = err.message;
    job.errorCode = err.code || '';
    onJobFinished(job);
  });
}

function onJobEvent(job, e) {
  const p = job.progress;
  if (e.type === 'phase') p.phase = e.phase;
  if (e.type === 'plan') {
    job.plan = { pages: e.pages, runs: e.runs };
    p.total = e.total;
  }
  if (e.type === 'folder') job.dir = e.dir;
  if (e.type === 'step') {
    p.done = e.done + (e.state === 'start' ? 0 : 0);
    p.current = e.state === 'start' ? { page: e.pageIndex, width: e.width, engine: e.engine } : null;
    job.steps[e.engine + ':' + e.width + ':' + e.pageIndex] = e.state;
  }
  if (e.type === 'links') p.links = { checked: e.checked, total: e.total };
  if (e.type === 'warn') job.warnings.push(e.text);
  send('jobs:event', { id: job.id, event: e, progress: p });
}

function onJobFinished(job) {
  job.finishedAt = new Date().toISOString();
  delete job.args.ai; // drop the decrypted key from memory
  active = null;
  pushJobs();
  if (job.monitorId) onMonitorJobDone(job);
  else if (job.status === 'done' && (!win || !win.isFocused()) && Notification.isSupported()) {
    const r = job.result;
    const n = new Notification({ title: 'Scan finished: ' + new URL(r.url).host, body: 'QA score ' + r.score + ' · ' + r.counts.high + ' high, ' + r.counts.medium + ' medium, ' + r.counts.low + ' low', icon: ICON });
    n.on('click', () => showWindow('#reports'));
    n.show();
  }
  setImmediate(pump);
}

// ---------- Monitors ----------
const DAY = 24 * 3600 * 1000;
const EVERY = { daily: DAY, weekly: 7 * DAY, monthly: 30 * DAY };

function monitorsDue() {
  const s = settings();
  const now = Date.now();
  for (const m of s.monitors) {
    if (m.paused) continue;
    if (jobs.some((j) => j.monitorId === m.id && (j.status === 'queued' || j.status === 'running'))) continue;
    const last = m.lastRun ? Date.parse(m.lastRun) : 0;
    if (now - last >= (EVERY[m.every] || DAY)) runMonitor(m).catch((e) => console.error('monitor', e.message));
  }
}

async function runMonitor(m) {
  const password = await decryptSecret(m.passwordEnc);
  return enqueue({ url: m.url, brandId: m.brandId, monitorId: m.id, compare: 'auto', password: password || undefined, options: { pdf: true } });
}

function onMonitorJobDone(job) {
  const s = settings();
  const m = s.monitors.find((x) => x.id === job.monitorId);
  if (!m) return;
  m.lastRun = job.finishedAt;
  m.lastStatus = job.status;
  if (job.status === 'done') {
    const r = job.result;
    m.history = (m.history || []).concat([{ at: job.finishedAt, score: r.score, high: r.counts.high, dir: r.dir }]).slice(-30);
    const prev = m.history.length > 1 ? m.history[m.history.length - 2] : null;
    const worse = prev && (r.score < prev.score - 2 || r.counts.high > prev.high);
    if (worse && Notification.isSupported()) {
      const n = new Notification({ title: 'Site changed: ' + new URL(r.url).host, body: 'QA score ' + prev.score + ' → ' + r.score + (r.comparison ? ' · ' + r.comparison.added + ' new issue(s)' : ''), icon: ICON });
      n.on('click', () => showWindow('#monitors'));
      n.show();
    }
  } else {
    m.lastError = job.error;
  }
  saveSettings(s);
  send('monitors:update', publicMonitors(s.monitors));
}

// ---------- Window and tray ----------
function createWindow() {
  win = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 1060,
    minHeight: 680,
    show: false,
    backgroundColor: '#0a2540',
    title: 'Breakpoint QA',
    icon: ICON,
    titleBarStyle: 'hidden',
    titleBarOverlay: process.platform === 'darwin' ? undefined : { color: '#00000000', symbolColor: '#c9d4e3', height: 38 },
    trafficLightPosition: { x: 16, y: 13 },
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false }
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => {
    if (!process.argv.includes('--hidden')) win.show();
  });
  // Links in the window open in the user's browser, never inside the app.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.on('close', (e) => {
    const s = settings();
    if (!quitting && s.app.closeToTray && (s.monitors.some((m) => !m.paused) || active)) {
      e.preventDefault();
      win.hide();
      ensureTray();
    }
  });
}

function showWindow(hash) {
  if (!win || win.isDestroyed()) createWindow();
  win.show();
  win.focus();
  if (hash) send('nav', hash);
}

function ensureTray() {
  if (tray) return;
  const img = nativeImage.createFromPath(ICON).resize({ width: 16, height: 16 });
  tray = new Tray(img);
  tray.setToolTip('Breakpoint QA');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Breakpoint QA', click: () => showWindow() },
    { label: 'Monitors', click: () => showWindow('#monitors') },
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } }
  ]));
  tray.on('click', () => showWindow());
}

// ---------- Updates ----------
let updater = null;
function initUpdates() {
  if (!app.isPackaged) return;
  try {
    updater = require('electron-updater').autoUpdater;
    updater.autoDownload = true;
    updater.on('update-available', (i) => send('updates:status', { state: 'available', version: i.version }));
    updater.on('update-not-available', () => send('updates:status', { state: 'latest' }));
    updater.on('download-progress', (p) => send('updates:status', { state: 'downloading', percent: Math.round(p.percent) }));
    updater.on('update-downloaded', (i) => send('updates:status', { state: 'ready', version: i.version }));
    updater.on('error', (e) => send('updates:status', { state: 'error', message: String(e && e.message || e).split('\n')[0] }));
    if (settings().app.autoUpdate) updater.checkForUpdates().catch(() => {});
  } catch (e) {
    updater = null;
  }
}

// ---------- IPC ----------
function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => fn(...args));
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return null;
  }
}

// Report folders the window asks about must be inside the reports folder.
function insideReports(dir) {
  const root = path.resolve(settings().reportsDir);
  const d = path.resolve(String(dir || ''));
  if (d !== root && d.startsWith(root + path.sep) && fs.existsSync(path.join(d, 'findings.json'))) return d;
  throw new Error('That report is not in the reports folder.');
}

function registerIpc() {
  handle('settings:get', () => publicSettings());
  handle('settings:save', (patch) => {
    const s = settings();
    for (const k of SAFE_KEYS) if (patch && patch[k] !== undefined) s[k] = patch[k];
    if (patch && patch.ai) {
      if (patch.ai.enabled !== undefined) s.ai.enabled = !!patch.ai.enabled;
      if (patch.ai.model) s.ai.model = String(patch.ai.model);
    }
    s.scan.maxPages = Math.max(1, Math.min(50, parseInt(s.scan.maxPages, 10) || 5));
    fs.mkdirSync(s.reportsDir, { recursive: true });
    saveSettings(s);
    applyLoginItem(s);
    return publicSettings();
  });

  handle('brands:save', (brand) => {
    const s = settings();
    const clean = {
      id: brand.id || crypto.randomUUID(),
      label: String(brand.label || brand.name || 'Brand').slice(0, 60),
      name: String(brand.name || '').slice(0, 80),
      tagline: String(brand.tagline || '').slice(0, 120),
      logo: /^data:image\/(png|jpe?g|svg\+xml|webp);base64,/i.test(brand.logo || '') ? brand.logo : '',
      accent: /^#[0-9a-f]{6}$/i.test(brand.accent || '') ? brand.accent : '#635bff',
      ctaHeading: String(brand.ctaHeading || '').slice(0, 80),
      ctaText: String(brand.ctaText || '').slice(0, 400),
      ctaLinkLabel: String(brand.ctaLinkLabel || '').slice(0, 80),
      ctaUrl: /^https?:\/\//i.test(brand.ctaUrl || '') ? String(brand.ctaUrl).slice(0, 400) : '',
      tiers: (brand.tiers || []).filter((t) => t && t.name).slice(0, 3).map((t) => ({ name: String(t.name).slice(0, 30), price: String(t.price || '').slice(0, 20), covers: String(t.covers || '').slice(0, 80) }))
    };
    const i = s.brands.findIndex((b) => b.id === clean.id);
    if (i >= 0) s.brands[i] = clean;
    else s.brands.push(clean);
    if (brand.makeActive) s.activeBrandId = clean.id;
    saveSettings(s);
    return publicSettings();
  });
  handle('brands:delete', (id) => {
    const s = settings();
    s.brands = s.brands.filter((b) => b.id !== id);
    if (!s.brands.length) s.brands = [Object.assign({}, settingsLib.UNBRANDED)];
    if (s.activeBrandId === id) s.activeBrandId = s.brands[0].id;
    saveSettings(s);
    return publicSettings();
  });
  handle('brands:activate', (id) => {
    const s = settings();
    if (s.brands.some((b) => b.id === id)) s.activeBrandId = id;
    saveSettings(s);
    return publicSettings();
  });

  handle('dialog:folder', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'], title: 'Choose where reports are saved' });
    return r.canceled ? '' : r.filePaths[0];
  });
  handle('dialog:logo', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openFile'], title: 'Choose a logo', filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'svg', 'webp'] }] });
    if (r.canceled) return '';
    const file = r.filePaths[0];
    const buf = fs.readFileSync(file);
    if (buf.length > 1024 * 1024) throw new Error('Choose a logo under 1 MB.');
    const ext = path.extname(file).slice(1).toLowerCase();
    const mime = ext === 'svg' ? 'image/svg+xml' : ext === 'jpg' ? 'image/jpeg' : 'image/' + ext;
    return 'data:' + mime + ';base64,' + buf.toString('base64');
  });

  handle('jobs:start', async (spec) => {
    const urls = (spec.urls || []).map((u) => String(u).trim()).filter(Boolean).slice(0, 100);
    if (!urls.length) throw new Error('Enter at least one website address.');
    const batchId = urls.length > 1 ? crypto.randomUUID() : '';
    const ids = [];
    for (const url of urls) ids.push(await enqueue({ url, brandId: spec.brandId, password: spec.password, compare: spec.compare, options: spec.options, batchId }));
    return ids;
  });
  handle('jobs:cancel', (id) => {
    const j = jobs.find((x) => x.id === id);
    if (!j) return false;
    if (j.status === 'queued') {
      j.status = 'cancelled';
      pushJobs();
      return true;
    }
    if (j.status === 'running' && j.handle) {
      j.cancelled = true;
      const child = j.handle.child();
      child.postMessage({ type: 'stop' });
      setTimeout(() => { if (j.status === 'running') child.kill(); }, 8000);
      return true;
    }
    return false;
  });
  handle('jobs:list', () => jobs.slice(-60).map(jobView));
  handle('jobs:clear', () => {
    for (let i = jobs.length - 1; i >= 0; i--) if (!['queued', 'running'].includes(jobs[i].status)) jobs.splice(i, 1);
    pushJobs();
    return true;
  });

  handle('reports:list', () => history.list(settings().reportsDir));
  handle('reports:detail', (dir) => {
    const d = insideReports(dir);
    const data = readJson(path.join(d, 'findings.json'));
    const review = readJson(path.join(d, 'review.json'));
    const applied = applyReview(data, review);
    const summary = history.summarise(d);
    return Object.assign(summary, {
      summary: applied.summary,
      dismissedGroups: applied.dismissedGroups,
      comparison: readJson(path.join(d, 'compare.json')),
      groups: applied.groups.map((g) => ({
        id: g.id, title: g.title, severity: g.severity, category: g.category, safariOnly: !!g.safariOnly, viewports: g.viewports, webkitViewports: g.webkitViewports || [],
        sizeIndependent: g.sizeIndependent, pages: g.pages.length, note: g.reviewNote, count: g.count
      })),
      overlays: data.overlays || [], menu: data.menu || [], webkitVersion: data.webkit || '', browser: data.browser
    });
  });
  handle('reports:open', (dir, kind) => {
    const d = insideReports(dir);
    if (kind === 'folder') return shell.openPath(d);
    const file = path.join(d, kind === 'pdf' ? 'report.pdf' : 'report.html');
    if (!fs.existsSync(file)) throw new Error('That file has not been created for this report.');
    return shell.openPath(file);
  });
  handle('reports:view', (dir) => {
    const d = insideReports(dir);
    const viewer = new BrowserWindow({
      width: 1100, height: 860, parent: win, backgroundColor: '#f6f9fc', title: 'Report', icon: ICON, autoHideMenuBar: true,
      webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: false }
    });
    viewer.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https:\/\//i.test(url)) shell.openExternal(url);
      return { action: 'deny' };
    });
    viewer.webContents.on('will-navigate', (e, url) => {
      e.preventDefault();
      if (/^https:\/\//i.test(url)) shell.openExternal(url);
    });
    viewer.loadFile(path.join(d, 'report.html'));
    return true;
  });
  handle('reports:delete', async (dir) => {
    const d = insideReports(dir);
    await shell.trashItem(d);
    return true;
  });
  handle('reports:compare', async (baselineDir, currentDir) => {
    const b = insideReports(baselineDir);
    const c = insideReports(currentDir);
    return runTask('compare', { baselineDir: b, currentDir: c, pdf: settings().scan.pdf }).promise;
  });
  handle('reports:rereview', async (dir) => {
    const d = insideReports(dir);
    const s = settings();
    const job = readJson(path.join(d, 'job.json')) || {};
    const brand = settingsLib.brandById(s, job.brandId || s.activeBrandId);
    return runTask('rereview', {
      dir: d,
      job: { brand, pdf: s.scan.pdf, ai: s.ai.enabled && s.ai.apiKeyEnc ? { enabled: true, model: s.ai.model, apiKey: await apiKey(s) } : null }
    }).promise;
  });

  handle('browsers:detect', () => runTask('detect-browsers', {}).promise);
  handle('browsers:install', (type) => {
    if (!['chromium', 'webkit'].includes(type)) throw new Error('Unknown browser');
    return runTask('install-browser', { type }, (e) => send('browsers:log', { type, text: e.text })).promise;
  });

  handle('ai:setKey', async (key) => {
    key = String(key || '').trim();
    if (!/^sk-ant-[A-Za-z0-9_-]{20,}$/.test(key)) throw new Error('That does not look like an Anthropic API key (it starts with sk-ant-).');
    if (!(await safeStorage.isAsyncEncryptionAvailable())) throw new Error('This computer cannot store the key securely, so it was not saved.');
    const s = settings();
    s.ai.apiKeyEnc = (await safeStorage.encryptStringAsync(key)).toString('base64');
    s.ai.enabled = true;
    saveSettings(s);
    return publicSettings();
  });
  handle('ai:clearKey', () => {
    const s = settings();
    s.ai.apiKeyEnc = '';
    s.ai.enabled = false;
    saveSettings(s);
    return publicSettings();
  });
  handle('ai:test', async () => {
    const s = settings();
    const key = await apiKey(s);
    if (!key) return { ok: false, error: 'No API key saved.' };
    return runTask('test-key', { apiKey: key, model: s.ai.model }).promise;
  });

  // A password sent with the monitor replaces the saved one; clearPassword removes it; otherwise the saved one is kept.
  handle('monitors:save', async (m) => {
    const s = settings();
    const existing = s.monitors.find((x) => x.id === m.id);
    let passwordEnc = existing ? existing.passwordEnc || '' : '';
    if (m.clearPassword) passwordEnc = '';
    else if (m.password) passwordEnc = await encryptSecret(String(m.password));
    const clean = {
      id: m.id || crypto.randomUUID(), url: String(m.url || '').trim(), every: EVERY[m.every] ? m.every : 'weekly',
      brandId: m.brandId || s.activeBrandId, paused: !!m.paused, passwordEnc,
      lastRun: existing ? existing.lastRun : null, history: existing ? existing.history : [],
      createdAt: (existing && existing.createdAt) || new Date().toISOString()
    };
    if (!clean.url) throw new Error('Enter the site address to monitor.');
    const i = s.monitors.findIndex((x) => x.id === clean.id);
    if (i >= 0) s.monitors[i] = Object.assign({}, s.monitors[i], clean, { password: undefined });
    else s.monitors.push(clean);
    saveSettings(s);
    send('monitors:update', publicMonitors(s.monitors));
    return publicMonitors(s.monitors);
  });
  handle('monitors:delete', (id) => {
    const s = settings();
    s.monitors = s.monitors.filter((m) => m.id !== id);
    saveSettings(s);
    return publicMonitors(s.monitors);
  });
  handle('monitors:run', (id) => {
    const m = settings().monitors.find((x) => x.id === id);
    if (!m) throw new Error('Monitor not found');
    return runMonitor(m);
  });

  handle('app:info', async () => ({
    version: app.getVersion(), platform: process.platform, electron: process.versions.electron, packaged: app.isPackaged,
    dataDir: settingsLib.dataDir(), encryption: await safeStorage.isAsyncEncryptionAvailable()
  }));
  handle('app:external', (url) => {
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return true;
  });
  handle('app:clipboard', (text) => {
    clipboard.writeText(String(text || ''));
    return true;
  });
  handle('updates:check', async () => {
    if (!updater) return { state: 'unavailable', message: app.isPackaged ? 'Updates are not set up for this build.' : 'Updates work in the installed app, not in development.' };
    try {
      const r = await updater.checkForUpdates();
      return { state: r && r.updateInfo && r.updateInfo.version !== app.getVersion() ? 'available' : 'latest', version: r && r.updateInfo ? r.updateInfo.version : '' };
    } catch (e) {
      return { state: 'error', message: String(e.message || e).split('\n')[0] };
    }
  });
  handle('updates:install', () => {
    if (updater) {
      quitting = true;
      updater.quitAndInstall();
    }
    return true;
  });
}

// ---------- Start ----------
app.setAppUserModelId('com.pixelatedarc.breakpointqa');
app.on('second-instance', () => showWindow());
app.whenReady().then(() => {
  const s = settings();
  fs.mkdirSync(s.reportsDir, { recursive: true });
  registerIpc();
  createWindow();
  if (process.argv.includes('--hidden')) ensureTray();
  initUpdates();
  setTimeout(monitorsDue, 20000);
  setInterval(monitorsDue, 5 * 60 * 1000);
  app.on('activate', () => showWindow());
});
app.on('before-quit', () => {
  quitting = true;
  if (active && active.handle) {
    try { active.handle.child().kill(); } catch (e) { /* already gone */ }
  }
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
