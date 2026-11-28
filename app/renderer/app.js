/* Breakpoint QA window. Plain JavaScript, no framework. All site and user data is escaped
   with esc() before it goes into the page. */
(function () {
  const bp = window.bp;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const state = {
    settings: null,
    info: null,
    jobs: [],
    reports: [],
    focusJob: null,
    browsers: null,
    gradients: [],
    password: '',
    compareLast: false,
    lastResultDir: null
  };

  // ---------- Icons (24px stroke icons) ----------
  const ICONS = {
    scan: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/><path d="M11 8v6M8 11h6"/>',
    batch: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><rect x="3" y="12" width="18" height="5" rx="1.5" opacity=".7"/><path d="M6 20h12"/>',
    reports: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    compare: '<path d="M8 4v16M16 4v16"/><path d="m4 8 4-4 4 4M12 16l4 4 4-4"/>',
    monitor: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
    brand: '<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="15.5" cy="10" r="1.3"/><path d="M12 21a2.5 2.5 0 0 1 0-5h1.5a2.5 2.5 0 0 0 2.5-2.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    check: '<path d="m5 12 5 5 9-10"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    file: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.7L20 8"/><path d="M20 3v5h-5"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    chevron: '<path d="m9 6 6 6-6 6"/>',
    phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="m9 12 2 2 4-4"/>',
    bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>'
  };
  const icon = (name, cls) => '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';

  // ---------- Helpers ----------
  const hostOf = (u) => { try { return new URL(/^https?:/i.test(u) ? u : 'https://' + u).host.replace(/^www\./, ''); } catch (e) { return u; } };
  const pathOf = (u) => { try { return new URL(u).pathname || '/'; } catch (e) { return u; } };
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } };
  const fmtDay = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return iso; } };
  const ago = (iso) => {
    const s = (Date.now() - Date.parse(iso)) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    return Math.round(s / 86400) + ' d ago';
  };
  const scoreClass = (s) => (s >= 75 ? 'good' : s >= 55 ? 'mid' : 'bad');
  const grade = (s) => (s >= 90 ? 'Excellent' : s >= 75 ? 'Good' : s >= 55 ? 'Needs work' : 'Poor');
  const gradeColor = (s) => (s >= 75 ? '#0e9f6e' : s >= 55 ? '#c26e00' : '#df1b41');
  const AV = ['#635bff', '#0a2540', '#00a2c7', '#e2437a', '#d97a00', '#0e9f6e', '#7a3fd1'];
  const avatarColor = (h) => AV[Array.from(h || '').reduce((a, c) => a + c.charCodeAt(0), 0) % AV.length];
  const activeBrand = () => state.settings.brands.find((b) => b.id === state.settings.activeBrandId) || state.settings.brands[0];
  const call = async (channel, ...args) => {
    try {
      return await bp.invoke(channel, ...args);
    } catch (e) {
      toast(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), 'error');
      throw e;
    }
  };

  function toast(text, kind) {
    const el = document.createElement('div');
    el.className = 'toast ' + (kind || 'ok');
    el.innerHTML = icon(kind === 'error' ? 'x' : 'check') + '<span>' + esc(text) + '</span>';
    $('#toasts').appendChild(el);
    setTimeout(() => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 320);
    }, kind === 'error' ? 6500 : 3200);
  }

  function countUp(el, to, ms) {
    const from = 0;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / (ms || 1200));
      const e = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function ringHtml(score, size) {
    const r = 62;
    const c = 2 * Math.PI * r;
    return '<div class="ring" style="width:' + (size || 148) + 'px;height:' + (size || 148) + 'px" data-score="' + score + '">' +
      '<svg viewBox="0 0 148 148"><circle class="track" cx="74" cy="74" r="' + r + '" fill="none" stroke-width="12"/>' +
      '<circle class="val" cx="74" cy="74" r="' + r + '" fill="none" stroke="url(#rg' + score + ')" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + c.toFixed(1) + '"/>' +
      '<defs><linearGradient id="rg' + score + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#80e9ff"/><stop offset=".5" stop-color="#635bff"/><stop offset="1" stop-color="' + (score >= 75 ? '#0e9f6e' : score >= 55 ? '#ffb347' : '#ff6b8b') + '"/></linearGradient></defs></svg>' +
      '<div class="center"><b class="num">0</b><small style="color:' + gradeColor(score) + '">' + grade(score) + '</small></div></div>';
  }

  function animateRings(root) {
    $$('.ring[data-score]', root).forEach((ring) => {
      const score = +ring.dataset.score;
      const val = $('.val', ring);
      const c = 2 * Math.PI * 62;
      requestAnimationFrame(() => requestAnimationFrame(() => { val.style.strokeDashoffset = (c * (1 - score / 100)).toFixed(1); }));
      countUp($('b', ring), score, 1400);
    });
  }

  function sparkline(points) {
    if (!points.length) return '<span class="muted small">No runs yet</span>';
    const w = 140;
    const h = 38;
    const xs = points.length === 1 ? [w / 2] : points.map((_, i) => 4 + (i * (w - 8)) / (points.length - 1));
    const ys = points.map((p) => h - 4 - (p / 100) * (h - 8));
    const d = xs.map((x, i) => (i ? 'L' : 'M') + x.toFixed(1) + ' ' + ys[i].toFixed(1)).join(' ');
    const area = d + ' L' + xs[xs.length - 1].toFixed(1) + ' ' + h + ' L' + xs[0].toFixed(1) + ' ' + h + ' Z';
    return '<svg class="spark" viewBox="0 0 ' + w + ' ' + h + '"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#635bff" stop-opacity=".25"/><stop offset="1" stop-color="#635bff" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#sg)"/><path d="' + d + '" fill="none" stroke="#635bff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="' + xs[xs.length - 1].toFixed(1) + '" cy="' + ys[ys.length - 1].toFixed(1) + '" r="3.5" fill="#635bff"/></svg>';
  }

  function sizesText(g) {
    if (g.sizeIndependent) return 'Site-wide';
    const s = (g.viewports || []).slice().sort((a, b) => b - a);
    const wk = (g.webkitViewports || []).map((w) => 'Safari ' + w);
    const parts = [];
    if (s.length >= 7) parts.push('All sizes');
    else if (s.length) parts.push(s.map((w) => w + 'px').join(', '));
    return parts.concat(wk).join(' · ') || 'Site-wide';
  }

  // ---------- Overlay (modal / drawer) ----------
  function openOverlay(kind, html, onMount) {
    const root = $('#overlay');
    root.innerHTML = '<div class="scrim"></div><div class="' + kind + '"><button class="btn ghost icon-btn close-x" data-close>' + icon('x') + '</button>' + html + '</div>';
    $('.scrim', root).addEventListener('click', closeOverlay);
    $$('[data-close]', root).forEach((b) => b.addEventListener('click', closeOverlay));
    document.addEventListener('keydown', escClose);
    if (onMount) onMount($('.' + kind, root));
    animateRings(root);
  }
  function escClose(e) {
    if (e.key === 'Escape') closeOverlay();
  }
  function closeOverlay() {
    $('#overlay').innerHTML = '';
    document.removeEventListener('keydown', escClose);
  }

  // ---------- Navigation ----------
  const ROUTES = [
    { id: 'scan', label: 'New scan', icon: 'scan' },
    { id: 'batch', label: 'Batch scan', icon: 'batch' },
    { id: 'reports', label: 'Reports', icon: 'reports' },
    { id: 'compare', label: 'Before / after', icon: 'compare' },
    { id: 'monitors', label: 'Monitors', icon: 'monitor' },
    { section: 'Workspace' },
    { id: 'brands', label: 'Brands', icon: 'brand' },
    { id: 'settings', label: 'Settings', icon: 'settings' }
  ];

  function buildNav() {
    const nav = $('#nav');
    nav.insertAdjacentHTML('beforeend', ROUTES.map((r) => r.section
      ? '<div class="side-section">' + r.section + '</div>'
      : '<a href="#' + r.id + '" data-route="' + r.id + '">' + icon(r.icon) + '<span>' + r.label + '</span><span class="pill" data-pill="' + r.id + '" hidden></span></a>').join(''));
  }

  function moveIndicator() {
    const a = $('.nav a.active');
    const ind = $('#navIndicator');
    if (!a) {
      ind.style.opacity = 0;
      return;
    }
    ind.style.opacity = 1;
    ind.style.transform = 'translateY(' + a.offsetTop + 'px)';
  }

  function route() {
    return (location.hash || '#scan').slice(1).split('/')[0] || 'scan';
  }

  function render() {
    state.gradients.forEach((g) => g.destroy());
    state.gradients = [];
    const r = route();
    $$('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === r));
    moveIndicator();
    const view = $('#view');
    const fn = VIEWS[r] || VIEWS.scan;
    view.innerHTML = fn();
    view.scrollTop = 0;
    $$('.hero-bg', view).forEach((el) => state.gradients.push(window.MeshGradient.mount(el)));
    if (BIND[r]) BIND[r](view);
    animateRings(view);
  }

  // ---------- Shared option controls ----------
  function optionsHtml(prefix) {
    const s = state.settings.scan;
    const chip = (key, label, title) => '<label class="chip' + (s[key] ? ' on' : '') + '" title="' + esc(title) + '"><input type="checkbox" data-opt="' + key + '"' + (s[key] ? ' checked' : '') + '><span class="tick">' + icon('check') + '</span>' + label + '</label>';
    const brands = state.settings.brands.map((b) => '<option value="' + esc(b.id) + '"' + (b.id === state.settings.activeBrandId ? ' selected' : '') + '>' + esc(b.label || b.name || 'Brand') + '</option>').join('');
    return '<div class="options" data-options="' + prefix + '">' +
      '<div class="stepper"><button data-step="-1" aria-label="Fewer pages">−</button><b><span class="num" data-pages>' + s.maxPages + '</span> page' + (s.maxPages === 1 ? '' : 's') + '</b><button data-step="1" aria-label="More pages">+</button></div>' +
      chip('links', 'Broken links', 'Check every link on the scanned pages') +
      chip('webkit', 'Safari engine', 'Also test in WebKit, the engine used by Safari and every iPhone browser') +
      chip('cookies', 'Clear cookie banners', 'Accept cookie banners and close pop-ups before testing, like a visitor would') +
      chip('menu', 'Mobile menu', 'Tap the mobile menu button and check it opens and closes') +
      chip('a11y', 'Accessibility', 'Run automated WCAG 2.1 AA checks') +
      chip('pdf', 'PDF', 'Also save the report as a PDF') +
      '<select class="input" data-brand style="height:34px;border-radius:999px;font-size:13px;max-width:200px" title="Brand profile used on the report">' + brands + '</select>' +
      '</div>';
  }

  function bindOptions(root) {
    $$('[data-opt]', root).forEach((input) => input.addEventListener('change', async () => {
      input.closest('.chip').classList.toggle('on', input.checked);
      const scan = Object.assign({}, state.settings.scan, { [input.dataset.opt]: input.checked });
      if (input.dataset.opt === 'webkit' && input.checked) checkWebkit();
      state.settings = await call('settings:save', { scan });
    }));
    $$('[data-step]', root).forEach((b) => b.addEventListener('click', async () => {
      const n = Math.max(1, Math.min(50, state.settings.scan.maxPages + +b.dataset.step));
      state.settings = await call('settings:save', { scan: Object.assign({}, state.settings.scan, { maxPages: n }) });
      const el = $('[data-pages]', root);
      el.textContent = n;
      el.parentElement.lastChild.textContent = ' page' + (n === 1 ? '' : 's');
    }));
    const sel = $('[data-brand]', root);
    if (sel) sel.addEventListener('change', async () => { state.settings = await call('brands:activate', sel.value); });
  }

  async function checkWebkit() {
    if (!state.browsers) state.browsers = await call('browsers:detect');
    if (!state.browsers.webkit) toast('The Safari engine needs a one-time download. Open Settings > Browsers to get it.', 'error');
  }

  // ---------- Live job panel ----------
  const PHASES = {
    queued: 'Waiting in the queue', starting: 'Starting the browser', discover: 'Finding pages', chromium: 'Scanning in Chrome', webkit: 'Scanning in Safari\'s engine',
    links: 'Checking links', assemble: 'Collecting findings', review: 'Reviewing findings', ai: 'AI review of the screenshots', report: 'Building the report'
  };
  const logs = {};

  function pctOf(j) {
    const p = j.progress || {};
    if (j.status === 'done') return 100;
    if (!p.total) return p.phase === 'discover' ? 3 : 0;
    let pct = (p.done / p.total) * 82 + 4;
    if (p.phase === 'links' && p.links && p.links.total) pct = 86 + (p.links.checked / p.links.total) * 7;
    if (['assemble', 'review'].includes(p.phase)) pct = 94;
    if (p.phase === 'ai') pct = 96;
    if (p.phase === 'report') pct = 98;
    return Math.min(99, Math.round(pct));
  }

  function liveHtml(j) {
    const runs = (j.plan && j.plan.runs) || [];
    const pages = (j.plan && j.plan.pages) || [];
    const devices = runs.map((r) => {
      const w = Math.max(24, Math.min(118, (r.width / 1920) * 118));
      const h = r.width <= 478 ? 52 : r.width <= 991 ? 46 : 40;
      return '<div class="device' + (r.engine === 'webkit' ? ' safari' : '') + '" data-dev="' + r.engine + ':' + r.width + '"><div class="frame" style="width:' + w + 'px;height:' + h + 'px"><div class="check">' + icon('check') + '</div></div><span>' + (r.engine === 'webkit' ? 'Safari ' : '') + r.width + '</span></div>';
    }).join('');
    const matrix = pages.length ? '<div class="matrix" style="--cols:' + runs.length + '">' + pages.map((p, pi) => '<div class="mrow"><div class="mlabel" title="' + esc(p) + '">' + esc(pathOf(p)) + '</div>' +
      runs.map((r) => '<div class="cell" data-cell="' + r.engine + ':' + r.width + ':' + pi + '"></div>').join('') + '</div>').join('') + '</div>' : '';
    return '<div class="card live" id="live" data-job="' + j.id + '">' +
      '<div class="live-top"><div class="pct num"><span data-pct>' + pctOf(j) + '</span><small>%</small></div>' +
      '<div style="flex:1;min-width:0"><div class="phase"><span class="pulse"></span><span data-phase>' + esc(PHASES[(j.progress || {}).phase] || 'Starting') + '</span></div>' +
      '<div class="muted small" style="margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(hostOf(j.url)) + (pages.length ? ' · ' + pages.length + ' page' + (pages.length === 1 ? '' : 's') + ' × ' + runs.length + ' screen sizes' : '') + '</div>' +
      '<div class="bar"><i data-bar style="width:' + pctOf(j) + '%"></i></div></div>' +
      '<button class="btn sm" data-cancel="' + j.id + '">' + icon('stop') + 'Stop</button></div>' +
      (devices ? '<div class="devices">' + devices + '</div>' : '<div class="devices" style="justify-content:center;color:var(--muted);font-size:13px;min-height:90px;align-items:center">Opening the site in a real browser …</div>') +
      matrix +
      '<div class="log" data-log>' + (logs[j.id] || []).map(logLine).join('') + '</div></div>';
  }

  function logLine(t) {
    const cls = /FAILED|Error/.test(t) ? 'fail' : /Warning|skipped/.test(t) ? 'warn' : /\bok$/.test(t) ? 'ok' : '';
    return '<div class="' + cls + '">' + esc(t) + '</div>';
  }

  function applyStepClasses(root, j) {
    for (const [k, v] of Object.entries(j.steps || {})) {
      const cell = $('[data-cell="' + k + '"]', root);
      if (cell) cell.className = 'cell ' + v;
    }
    const runs = (j.plan && j.plan.runs) || [];
    const pages = (j.plan && j.plan.pages) || [];
    runs.forEach((r) => {
      const dev = $('[data-dev="' + r.engine + ':' + r.width + '"]', root);
      if (!dev) return;
      const states = pages.map((_, pi) => (j.steps || {})[r.engine + ':' + r.width + ':' + pi]);
      dev.classList.toggle('active', states.includes('start'));
      dev.classList.toggle('done', states.length > 0 && states.every((s) => s === 'done'));
      dev.classList.toggle('failed', states.includes('failed') && !states.includes('start'));
    });
  }

  function updateLive(j) {
    const live = $('#live');
    if (!live || live.dataset.job !== j.id) return;
    if (j.plan && !$('.matrix', live) && j.plan.pages.length) {
      live.outerHTML = liveHtml(j);
      bindLive();
      applyStepClasses($('#live'), j);
      return;
    }
    $('[data-pct]', live).textContent = pctOf(j);
    $('[data-bar]', live).style.width = pctOf(j) + '%';
    let phase = PHASES[(j.progress || {}).phase] || 'Working';
    if ((j.progress || {}).phase === 'links' && j.progress.links) phase += ' ' + j.progress.links.checked + ' / ' + j.progress.links.total;
    $('[data-phase]', live).textContent = phase;
    applyStepClasses(live, j);
  }

  function bindLive() {
    const b = $('#live [data-cancel]');
    if (b) b.addEventListener('click', () => call('jobs:cancel', b.dataset.cancel));
  }

  function updateActivity() {
    const running = state.jobs.find((j) => j.status === 'running');
    const queued = state.jobs.filter((j) => j.status === 'queued').length;
    const el = $('#activity');
    if (!running && !queued) {
      el.classList.remove('show');
      el.innerHTML = '';
    } else {
      el.classList.add('show');
      el.innerHTML = '<div class="row"><span>' + (running ? 'Scanning' : 'Queued') + '</span><span class="num">' + (running ? pctOf(running) + '%' : queued) + '</span></div>' +
        (running ? '<div class="host">' + esc(hostOf(running.url)) + (queued ? ' · ' + queued + ' more queued' : '') + '</div><div class="mini-bar"><i style="width:' + pctOf(running) + '%"></i></div>' : '<div class="host">' + queued + ' scan(s) waiting</div>');
    }
    const pill = $('[data-pill="batch"]');
    const n = state.jobs.filter((j) => j.batchId && (j.status === 'running' || j.status === 'queued')).length;
    pill.hidden = !n;
    pill.textContent = n;
  }

  // ---------- Result panel ----------
  function resultHtml(d, opts) {
    opts = opts || {};
    const top = d.groups.slice(0, 6).map((g, i) => '<li style="animation-delay:' + (0.05 * i).toFixed(2) + 's"><span class="sev ' + g.severity + '">' + g.severity + '</span>' +
      (g.safariOnly ? '<span class="sev safari">Safari</span>' : '') + '<span class="t">' + esc(g.title) + '</span><span class="w">' + esc(sizesText(g)) + '</span></li>').join('');
    const summary = (d.summary || '').split(/\n\s*\n/).filter(Boolean).map((p) => '<p>' + esc(p) + '</p>').join('');
    const cmp = d.comparison;
    const cmpHtml = cmp ? '<div class="card"><div class="card-head"><div><h3>Progress since ' + esc(fmtDay(cmp.baseline.scannedAt)) + '</h3><div class="sub">Compared with the earlier scan of this site</div></div></div>' +
      '<div class="delta"><div class="side"><b class="num">' + cmp.baseline.score + '</b><span>Score before</span></div><div class="arr">→</div><div class="side"><b class="num ' + (cmp.current.score >= cmp.baseline.score ? 'up' : 'down') + '">' + cmp.current.score + '</b><span>Score now</span></div>' +
      '<div style="width:24px"></div><div class="side"><b class="num">' + cmp.baseline.total + '</b><span>Issues before</span></div><div class="arr">→</div><div class="side"><b class="num ' + (cmp.current.total <= cmp.baseline.total ? 'up' : 'down') + '">' + cmp.current.total + '</b><span>Issues now</span></div></div>' +
      '<div class="cols3"><div><h4 class="ok">' + icon('check') + 'Fixed · ' + cmp.fixed.length + '</h4><ul>' + (cmp.fixed.slice(0, 6).map((x) => '<li><span class="sev ' + x.severity + '">' + x.severity + '</span>' + esc(x.title) + '</li>').join('') || '<li class="muted">None yet</li>') + '</ul></div>' +
      '<div><h4>Still open · ' + cmp.remaining.length + '</h4><ul>' + (cmp.remaining.slice(0, 6).map((x) => '<li><span class="sev ' + x.severity + '">' + x.severity + '</span>' + esc(x.title) + '</li>').join('') || '<li class="muted">None</li>') + '</ul></div>' +
      '<div><h4 class="bad">New · ' + cmp.added.length + '</h4><ul>' + (cmp.added.slice(0, 6).map((x) => '<li><span class="sev ' + x.severity + '">' + x.severity + '</span>' + esc(x.title) + '</li>').join('') || '<li class="muted">None</li>') + '</ul></div></div></div>' : '';
    const quote = d.quote ? '<div class="quote">' + icon('bolt') + '<div style="flex:1"><div class="small" style="font-weight:600">Suggested quote</div><div class="small">' + esc(d.quote.why) + '</div></div><b>' + esc(d.quote.price) + '</b></div>' : '';
    const seen = (d.seenNotMeasured || []).length ? '<div class="card"><h3>Seen in screenshots, not measured</h3><div class="sub">The AI review noticed these. Check them before mentioning them to the client.</div><ul class="small" style="margin:10px 0 0;padding-left:18px">' + d.seenNotMeasured.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '';
    const warn = d.blocked ? '<div class="card" style="background:#fff7ea;box-shadow:inset 0 0 0 1px #ffd59a"><b style="color:#7a4b00">This scan may not be valid.</b> <span style="color:#7a4b00">' + esc(d.blocked) + '</span></div>' : '';
    return '<div class="stack stagger">' + warn +
      '<div class="card"><div class="card-head"><div class="row" style="gap:14px"><div class="avatar" style="background:' + avatarColor(d.host) + '">' + esc((d.host || '?')[0]) + '</div>' +
      '<div><h3 style="font-size:18px">' + esc(d.host) + '</h3><div class="sub">' + esc(fmtDate(d.scannedAt)) + ' · ' + d.pages + ' page' + (d.pages === 1 ? '' : 's') + (d.webkit ? ' · Chrome + Safari engine' : ' · Chrome') +
      ' · <span class="tag ' + (d.reviewedBy === 'ai' ? 'ai' : '') + '">' + (d.reviewedBy === 'ai' ? 'AI reviewed' : 'Built-in review') + '</span></div></div></div>' +
      '<div class="row"><button class="btn primary" data-act="view" data-dir="' + esc(d.dir) + '">' + icon('eye') + 'Open report</button>' +
      (d.hasPdf ? '<button class="btn" data-act="pdf" data-dir="' + esc(d.dir) + '">' + icon('file') + 'PDF</button>' : '') +
      '<button class="btn ghost icon-btn" title="Open folder" data-act="folder" data-dir="' + esc(d.dir) + '">' + icon('folder') + '</button></div></div>' +
      '<div class="result-top">' + ringHtml(d.score) + '<div class="tiles">' +
      '<div class="tile high"><b class="num">' + d.counts.high + '</b><span>High priority</span></div>' +
      '<div class="tile medium"><b class="num">' + d.counts.medium + '</b><span>Medium priority</span></div>' +
      '<div class="tile low"><b class="num">' + d.counts.low + '</b><span>Low priority</span></div></div></div>' +
      (summary ? '<div class="divider"></div><div class="summary-text">' + summary + '</div>' : '') + '</div>' +
      cmpHtml +
      '<div class="grid g-side"><div class="card"><div class="card-head"><h3>Top issues</h3><span class="muted small">' + d.total + ' total' + (d.dismissedGroups && d.dismissedGroups.length ? ' · ' + d.dismissedGroups.length + ' false alarm(s) removed' : '') + '</span></div>' +
      (top ? '<ul class="issues">' + top + '</ul>' : '<div class="empty" style="padding:24px">' + icon('check') + '<h3>Nothing to fix</h3>The site came back clean.</div>') + '</div>' +
      '<div class="card"><div class="card-head"><h3>Message to the site owner</h3><button class="btn sm" data-act="copy">' + icon('copy') + 'Copy</button></div>' +
      '<div class="msg" data-msg>' + esc(d.message || 'No message.') + '</div>' + (quote ? '<div style="margin-top:12px">' + quote + '</div>' : '') +
      (opts.actions !== false ? '<div class="row wrap" style="margin-top:14px"><button class="btn sm" data-act="rescan" data-url="' + esc(d.url) + '">' + icon('refresh') + 'Re-scan & compare</button>' +
        (state.settings.ai.hasKey ? '<button class="btn sm" data-act="rereview" data-dir="' + esc(d.dir) + '">' + icon('spark') + 'AI review again</button>' : '') + '</div>' : '') +
      '</div></div>' + seen + '</div>';
  }

  function bindResult(root, d) {
    $$('[data-act]', root).forEach((b) => b.addEventListener('click', async () => {
      const act = b.dataset.act;
      if (act === 'view') call('reports:view', b.dataset.dir);
      if (act === 'pdf') call('reports:open', b.dataset.dir, 'pdf');
      if (act === 'folder') call('reports:open', b.dataset.dir, 'folder');
      if (act === 'copy') {
        await call('app:clipboard', d.message || '');
        toast('Message copied');
      }
      if (act === 'rescan') {
        await startScan([b.dataset.url], { compare: 'auto' });
        closeOverlay();
        location.hash = '#scan';
      }
      if (act === 'rereview') {
        b.disabled = true;
        b.innerHTML = icon('spark') + 'Reviewing …';
        try {
          await call('reports:rereview', b.dataset.dir);
          toast('Review updated');
          openReport(b.dataset.dir);
        } finally {
          b.disabled = false;
        }
      }
    }));
  }

  async function openReport(dir) {
    const d = await call('reports:detail', dir);
    openOverlay('drawer', resultHtml(d) + '<div class="row" style="margin-top:18px"><button class="btn sm danger" data-del="' + esc(d.dir) + '">' + icon('trash') + 'Delete report</button></div>', (el) => {
      bindResult(el, d);
      $('[data-del]', el).addEventListener('click', async () => {
        if (!confirm('Move this report to the recycle bin?')) return;
        await call('reports:delete', d.dir);
        closeOverlay();
        toast('Report deleted');
        await refreshReports();
        render();
      });
    });
  }

  async function refreshReports() {
    state.reports = await call('reports:list');
  }

  async function startScan(urls, extra) {
    extra = extra || {};
    const ids = await call('jobs:start', {
      urls, brandId: state.settings.activeBrandId, password: extra.password || undefined,
      compare: extra.compare || (state.compareLast ? 'auto' : null)
    });
    if (urls.length === 1) state.focusJob = ids[0];
    return ids;
  }

  // ---------- Views ----------
  const VIEWS = {};
  const BIND = {};

  VIEWS.scan = () => {
    const recent = state.reports.slice(0, 4);
    const focus = state.jobs.find((j) => j.id === state.focusJob);
    let panel = '';
    if (focus && (focus.status === 'running' || focus.status === 'queued')) panel = liveHtml(focus);
    else if (focus && focus.status === 'failed') panel = '<div class="card" style="box-shadow:inset 0 0 0 1px #f6c2cc"><h3 style="color:var(--high)">The scan could not finish</h3><p class="muted" style="margin:6px 0 0">' + esc(focus.error) + '</p>' +
      (focus.errorCode === 'PASSWORD_REQUIRED' || focus.errorCode === 'PASSWORD_WRONG' ? '<p style="margin:10px 0 0">Open “Password-protected site” above, enter the site password and scan again.</p>' : '') +
      (focus.errorCode === 'NO_BROWSER' ? '<p style="margin:10px 0 0"><a href="#settings">Open Settings > Browsers</a> to download a browser.</p>' : '') + '</div>';
    else if (focus && focus.status === 'done') panel = '<div id="resultSlot"></div>';
    return '<section class="hero"><div class="hero-bg"></div><div class="hero-inner">' +
      '<div class="eyebrow">Responsive QA · ' + (state.settings.viewports || []).length + ' screen sizes · real browsers</div>' +
      '<h1>Find what\'s broken before the client does.</h1>' +
      '<p class="lead">Paste a link. Breakpoint scans the site at every breakpoint, removes false alarms and hands you a client-ready report.</p>' +
      '<form class="scanbar" id="scanForm">' + icon('globe', 'globe') + '<input id="url" placeholder="yourclient.com or https://site.webflow.io" autocomplete="off" spellcheck="false">' +
      '<button class="btn primary lg" type="submit">Run scan ' + icon('arrow', 'arrow') + '</button></form></div></section>' +
      '<div class="page lift" style="padding-top:0">' +
      '<div class="card" style="margin-bottom:18px">' + optionsHtml('scan') +
      '<details class="disclose"' + (state.password ? ' open' : '') + '><summary>' + icon('chevron') + 'Password-protected site or compare with the last scan</summary><div class="inner grid g2">' +
      '<div class="field"><label>Site password</label><input class="input" type="password" id="sitePw" placeholder="For password-protected Webflow sites" value="' + esc(state.password) + '"><span class="hint">Used for this scan only. It is not saved.</span></div>' +
      '<div class="field"><label>Before / after</label><label class="row" style="height:40px"><span class="toggle"><input type="checkbox" id="cmpLast"' + (state.compareLast ? ' checked' : '') + '><i></i></span><span class="small">Compare with the last scan of the same site</span></label><span class="hint">Adds a “Fixed / Still open / New” section to the report.</span></div>' +
      '</div></details></div>' +
      panel +
      (recent.length ? '<div class="card" style="margin-top:18px"><div class="card-head"><h3>Recent reports</h3><a class="btn sm ghost" href="#reports">All reports ' + icon('arrow', 'arrow') + '</a></div><div class="rlist">' + recent.map(reportRow).join('') + '</div></div>'
        : (!panel ? '<div class="grid g3 stagger" style="margin-top:6px">' +
          featureCard('layers', 'Every breakpoint', '1920 down to 375px, plus Safari\'s engine, in real browsers.') +
          featureCard('shield', 'No false alarms', 'Built-in review rules remove intended design and third-party noise.') +
          featureCard('compare', 'Proof of work', 'Re-scan after a fix to show the client exactly what changed.') + '</div>' : '')) +
      '</div>';
  };

  function featureCard(ic, title, text) {
    return '<div class="card"><div style="width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:var(--blurple-soft);color:var(--blurple);margin-bottom:12px">' + icon(ic) + '</div><h3>' + title + '</h3><p class="muted" style="margin:6px 0 0">' + text + '</p></div>';
  }

  function reportRow(r, i) {
    return '<div class="ritem" data-open="' + esc(r.dir) + '" style="animation-delay:' + ((i || 0) * 0.04).toFixed(2) + 's">' +
      '<div class="avatar" style="background:' + avatarColor(r.host) + '">' + esc((r.host || '?')[0]) + '</div>' +
      '<div style="min-width:0"><div class="host">' + esc(r.host) + '</div><div class="meta"><span>' + esc(fmtDate(r.scannedAt)) + '</span><span>' + r.pages + ' page' + (r.pages === 1 ? '' : 's') + '</span>' +
      (r.reviewedBy === 'ai' ? '<span class="tag ai">AI reviewed</span>' : '') + (r.compare ? '<span class="tag green">' + r.compare.fixed + ' fixed</span>' : '') + (r.blocked ? '<span class="tag" style="color:#7a4b00;background:#fff3e0">blocked</span>' : '') + '</div></div>' +
      '<div class="counts"><span class="sev high">' + r.counts.high + '</span><span class="sev medium">' + r.counts.medium + '</span><span class="sev low">' + r.counts.low + '</span></div>' +
      '<div class="score-badge ' + scoreClass(r.score) + ' num">' + r.score + '</div></div>';
  }

  function bindReportRows(root) {
    $$('[data-open]', root).forEach((el) => el.addEventListener('click', () => openReport(el.dataset.open)));
  }

  BIND.scan = async (view) => {
    bindOptions(view);
    bindLive();
    bindReportRows(view);
    const focus = state.jobs.find((j) => j.id === state.focusJob);
    if (focus && focus.status === 'running') applyStepClasses(view, focus);
    $('#sitePw').addEventListener('input', (e) => { state.password = e.target.value; });
    $('#cmpLast').addEventListener('change', (e) => { state.compareLast = e.target.checked; });
    $('#scanForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const url = $('#url').value.trim();
      if (!url) {
        $('#url').focus();
        toast('Paste a website address first.', 'error');
        return;
      }
      await startScan([url], { password: state.password });
      render();
    });
    if (focus && focus.status === 'done' && focus.result) {
      const d = await call('reports:detail', focus.result.dir);
      const slot = $('#resultSlot');
      if (slot) {
        slot.innerHTML = resultHtml(d);
        bindResult(slot, d);
        animateRings(slot);
      }
    }
    if (!focus) setTimeout(() => { const u = $('#url'); if (u) u.focus(); }, 300);
  };

  VIEWS.batch = () => {
    const batchJobs = state.jobs.filter((j) => j.batchId).slice().reverse();
    const statusTag = (j) => ({
      queued: '<span class="tag">Queued</span>', running: '<span class="tag ai">Scanning ' + pctOf(j) + '%</span>', done: '<span class="tag green">Done</span>',
      failed: '<span class="tag" style="background:var(--high-soft);color:var(--high)">Failed</span>', cancelled: '<span class="tag">Stopped</span>'
    }[j.status]);
    return '<div class="page"><div class="page-head"><div><div class="eyebrow">Batch</div><h1>Scan a list of sites</h1><p>Paste one address per line. Scans run one after another, so you can queue a list of prospects and come back to finished reports.</p></div></div>' +
      '<div class="grid g-side"><div class="card"><div class="field"><label>Websites</label><textarea class="input" id="batchUrls" rows="9" placeholder="first-prospect.com&#10;second-prospect.com&#10;https://third.webflow.io"></textarea></div>' +
      '<div style="margin-top:14px">' + optionsHtml('batch') + '</div>' +
      '<div class="row" style="margin-top:16px"><button class="btn primary" id="batchGo">' + icon('play') + 'Queue scans</button><span class="muted small" id="batchCount"></span></div></div>' +
      '<div class="card"><div class="card-head"><h3>Queue</h3>' + (batchJobs.some((j) => !['queued', 'running'].includes(j.status)) ? '<button class="btn sm ghost" id="clearDone">Clear finished</button>' : '') + '</div>' +
      (batchJobs.length ? '<div class="stagger">' + batchJobs.map((j) => '<div class="row between" style="padding:10px 0;border-top:1px solid var(--line-2)"><div style="min-width:0"><div style="color:var(--ink);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(hostOf(j.url)) + '</div>' +
        (j.status === 'done' ? '<div class="small muted">Score ' + j.result.score + ' · ' + j.result.counts.high + ' high</div>' : j.error ? '<div class="small" style="color:var(--high)">' + esc(j.error) + '</div>' : '') + '</div>' +
        '<div class="row">' + statusTag(j) + (j.status === 'done' ? '<button class="btn sm" data-open="' + esc(j.result.dir) + '">Open</button>' : '') +
        (['queued', 'running'].includes(j.status) ? '<button class="btn sm ghost icon-btn" data-cancel="' + j.id + '" title="Stop">' + icon('x') + '</button>' : '') + '</div></div>').join('') + '</div>'
        : '<div class="empty" style="padding:30px 10px">' + icon('batch') + '<div>Queued scans appear here.</div></div>') + '</div></div></div>';
  };

  BIND.batch = (view) => {
    bindOptions(view);
    bindReportRows(view);
    const ta = $('#batchUrls');
    const count = () => {
      const n = ta.value.split(/\s+/).filter(Boolean).length;
      $('#batchCount').textContent = n ? n + ' site' + (n === 1 ? '' : 's') : '';
    };
    ta.addEventListener('input', count);
    $('#batchGo').addEventListener('click', async () => {
      const urls = ta.value.split(/\s+/).map((s) => s.trim()).filter(Boolean);
      if (!urls.length) return toast('Add at least one address.', 'error');
      await startScan(urls, {});
      toast(urls.length + ' scan(s) queued');
      ta.value = '';
      render();
    });
    $$('[data-cancel]', view).forEach((b) => b.addEventListener('click', () => call('jobs:cancel', b.dataset.cancel)));
    const clear = $('#clearDone');
    if (clear) clear.addEventListener('click', async () => { await call('jobs:clear'); });
  };

  VIEWS.reports = () => {
    return '<div class="page"><div class="page-head"><div><div class="eyebrow">History</div><h1>Reports</h1><p>Every scan is saved to <code class="small">' + esc(state.settings.reportsDir) + '</code>.</p></div>' +
      '<a class="btn primary" href="#scan">' + icon('plus') + 'New scan</a></div>' +
      '<div class="toolbar"><div class="search">' + icon('scan') + '<input class="input" id="q" placeholder="Search sites"></div><span class="muted small" id="rcount"></span></div>' +
      '<div id="rlist" class="rlist"></div></div>';
  };

  BIND.reports = (view) => {
    const draw = () => {
      const q = $('#q').value.trim().toLowerCase();
      const list = state.reports.filter((r) => !q || r.host.toLowerCase().includes(q));
      $('#rcount').textContent = list.length + ' report' + (list.length === 1 ? '' : 's');
      $('#rlist').innerHTML = list.length ? list.map(reportRow).join('') : '<div class="card empty">' + icon('reports') + '<h3>No reports yet</h3><div>Run your first scan and it will appear here.</div></div>';
      bindReportRows(view);
    };
    $('#q').addEventListener('input', draw);
    draw();
  };

  VIEWS.compare = () => {
    const hosts = Array.from(new Set(state.reports.map((r) => r.host))).filter((h) => state.reports.filter((r) => r.host === h).length > 1);
    return '<div class="page"><div class="page-head"><div><div class="eyebrow">Proof of work</div><h1>Before / after</h1><p>Pick two scans of the same site. The newer report gets a “Fixed / Still open / New” section you can send to the client.</p></div></div>' +
      (hosts.length ? '<div class="card"><div class="grid g3" style="align-items:end"><div class="field"><label>Site</label><select class="input" id="cHost">' + hosts.map((h) => '<option>' + esc(h) + '</option>').join('') + '</select></div>' +
        '<div class="field"><label>Before</label><select class="input" id="cBefore"></select></div><div class="field"><label>After</label><select class="input" id="cAfter"></select></div></div>' +
        '<div class="row" style="margin-top:16px"><button class="btn primary" id="cGo">' + icon('compare') + 'Compare and update report</button></div></div><div id="cResult" style="margin-top:18px"></div>'
        : '<div class="card empty">' + icon('compare') + '<h3>Two scans of the same site needed</h3><div>Scan a site, fix the issues, then use “Re-scan & compare” on its report.</div></div>') + '</div>';
  };

  BIND.compare = (view) => {
    const host = $('#cHost');
    if (!host) return;
    const fill = () => {
      const list = state.reports.filter((r) => r.host === host.value);
      const opt = (r) => '<option value="' + esc(r.dir) + '">' + esc(fmtDate(r.scannedAt)) + ' · score ' + r.score + '</option>';
      $('#cAfter').innerHTML = list.map(opt).join('');
      $('#cBefore').innerHTML = list.map(opt).join('');
      if (list[1]) $('#cBefore').value = list[1].dir;
    };
    host.addEventListener('change', fill);
    fill();
    $('#cGo').addEventListener('click', async () => {
      const b = $('#cBefore').value;
      const a = $('#cAfter').value;
      if (a === b) return toast('Pick two different scans.', 'error');
      const btn = $('#cGo');
      btn.disabled = true;
      btn.innerHTML = icon('compare') + 'Comparing …';
      try {
        await call('reports:compare', b, a);
        await refreshReports();
        const d = await call('reports:detail', a);
        const slot = $('#cResult');
        slot.innerHTML = resultHtml(d, { actions: false });
        bindResult(slot, d);
        animateRings(slot);
        toast('Report updated with the before/after section');
      } finally {
        btn.disabled = false;
        btn.innerHTML = icon('compare') + 'Compare and update report';
      }
    });
  };

  VIEWS.monitors = () => {
    const mons = state.settings.monitors || [];
    const brands = state.settings.brands.map((b) => '<option value="' + esc(b.id) + '">' + esc(b.label || b.name || 'Brand') + '</option>').join('');
    const every = { daily: 'Every day', weekly: 'Every week', monthly: 'Every month' };
    const next = (m) => {
      if (m.paused) return 'Paused';
      if (!m.lastRun) return 'Runs shortly';
      const ms = { daily: 864e5, weekly: 6048e5, monthly: 2592e6 }[m.every];
      const t = Date.parse(m.lastRun) + ms;
      return t < Date.now() ? 'Due now' : 'Next ' + fmtDay(new Date(t).toISOString());
    };
    return '<div class="page"><div class="page-head"><div><div class="eyebrow">Retainers</div><h1>Monitors</h1><p>Re-scan client sites on a schedule. Each run is compared with the last one, and you get a notification when something breaks. Monitors run while Breakpoint is open or in the system tray.</p></div></div>' +
      '<div class="card" style="margin-bottom:18px"><div class="grid" style="grid-template-columns:2fr 1.2fr 1fr 1fr auto;align-items:end">' +
      '<div class="field"><label>Site</label><input class="input" id="mUrl" placeholder="client-site.com"></div>' +
      '<div class="field"><label>Site password <span class="muted" style="font-weight:400">(optional)</span></label><input class="input" type="password" id="mPw" placeholder="Password-protected sites" autocomplete="new-password"></div>' +
      '<div class="field"><label>How often</label><select class="input" id="mEvery"><option value="daily">Every day</option><option value="weekly" selected>Every week</option><option value="monthly">Every month</option></select></div>' +
      '<div class="field"><label>Brand</label><select class="input" id="mBrand">' + brands + '</select></div>' +
      '<button class="btn primary" id="mAdd" style="height:40px">' + icon('plus') + 'Add monitor</button></div></div>' +
      (mons.length ? mons.map((m, i) => {
        const last = (m.history || [])[m.history.length - 1];
        return '<div class="mon" style="animation-delay:' + (i * 0.05).toFixed(2) + 's"><div style="min-width:0"><div class="row"><span class="' + (m.paused ? 'dot-paused' : 'dot-live') + '"></span><b style="color:var(--ink)">' + esc(hostOf(m.url)) + '</b></div>' +
          '<div class="small muted" style="margin-top:3px">' + every[m.every] + (m.hasPassword ? ' · ' + icon('lock', 'inline-ic') + 'password saved' : '') + ' · ' + esc(next(m)) + (m.lastRun ? ' · last run ' + esc(ago(m.lastRun)) : '') + (m.lastStatus === 'failed' ? ' · <span style="color:var(--high)">last run failed</span>' : '') + '</div></div>' +
          sparkline((m.history || []).map((h) => h.score)) +
          (last ? '<div class="score-badge ' + scoreClass(last.score) + ' num">' + last.score + '</div>' : '<div></div>') +
          '<div class="row"><button class="btn sm" data-run="' + m.id + '" title="Run now">' + icon('play') + 'Run</button>' +
          (last ? '<button class="btn sm ghost" data-open="' + esc(last.dir) + '">Report</button>' : '') +
          '<button class="btn sm ghost icon-btn" data-pw="' + m.id + '" title="' + (m.hasPassword ? 'Change or remove the site password' : 'Add a site password') + '">' + icon('lock') + '</button>' +
          '<button class="btn sm ghost icon-btn" data-pause="' + m.id + '" title="' + (m.paused ? 'Resume' : 'Pause') + '">' + icon(m.paused ? 'play' : 'pause') + '</button>' +
          '<button class="btn sm ghost icon-btn" data-delmon="' + m.id + '" title="Delete">' + icon('trash') + '</button></div></div>';
      }).join('') : '<div class="card empty">' + icon('monitor') + '<h3>No monitors yet</h3><div>Add a client site above to keep an eye on it.</div></div>') + '</div>';
  };

  BIND.monitors = (view) => {
    $('#mBrand').value = state.settings.activeBrandId;
    $('#mAdd').addEventListener('click', async () => {
      const url = $('#mUrl').value.trim();
      if (!url) return toast('Enter a site address.', 'error');
      await call('monitors:save', { url, every: $('#mEvery').value, brandId: $('#mBrand').value, password: $('#mPw').value });
      state.settings = await call('settings:get');
      toast('Monitor added. The first run starts shortly.');
      render();
    });
    $$('[data-run]', view).forEach((b) => b.addEventListener('click', async () => {
      await call('monitors:run', b.dataset.run);
      toast('Monitor run queued');
    }));
    $$('[data-pw]', view).forEach((b) => b.addEventListener('click', () => {
      const m = state.settings.monitors.find((x) => x.id === b.dataset.pw);
      openOverlay('modal', '<h2>Site password</h2><p class="muted" style="margin:4px 0 18px">For ' + esc(hostOf(m.url)) + '. Used only to unlock the site when this monitor runs. It is stored encrypted by your operating system.</p>' +
        '<div class="field"><label>' + (m.hasPassword ? 'New password' : 'Password') + '</label><input class="input" type="password" id="pwNew" autocomplete="new-password"></div>' +
        '<div class="row" style="margin-top:20px">' + (m.hasPassword ? '<button class="btn ghost danger" id="pwClear">' + icon('trash') + 'Remove password</button>' : '') +
        '<span class="spacer"></span><button class="btn" data-close>Cancel</button><button class="btn primary" id="pwSave">Save</button></div>', (el) => {
        setTimeout(() => $('#pwNew', el).focus(), 50);
        $('#pwSave', el).addEventListener('click', async () => {
          const pw = $('#pwNew', el).value;
          if (!pw) return toast('Enter the password, or press Cancel.', 'error');
          await call('monitors:save', Object.assign({}, m, { password: pw }));
          state.settings = await call('settings:get');
          closeOverlay();
          toast('Site password saved');
          render();
        });
        const clr = $('#pwClear', el);
        if (clr) clr.addEventListener('click', async () => {
          await call('monitors:save', Object.assign({}, m, { clearPassword: true }));
          state.settings = await call('settings:get');
          closeOverlay();
          toast('Site password removed');
          render();
        });
      });
    }));
    $$('[data-pause]', view).forEach((b) => b.addEventListener('click', async () => {
      const m = state.settings.monitors.find((x) => x.id === b.dataset.pause);
      await call('monitors:save', Object.assign({}, m, { paused: !m.paused }));
      state.settings = await call('settings:get');
      render();
    }));
    $$('[data-delmon]', view).forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this monitor? Its past reports stay in Reports.')) return;
      await call('monitors:delete', b.dataset.delmon);
      state.settings = await call('settings:get');
      render();
    }));
    bindReportRows(view);
  };

  const ACCENTS = ['#635bff', '#0a2540', '#00a2c7', '#0e9f6e', '#e2437a', '#ff5a1f', '#d97a00', '#7a3fd1', '#111111'];

  VIEWS.brands = () => {
    const b = state.settings.brands;
    return '<div class="page"><div class="page-head"><div><div class="eyebrow">White label</div><h1>Brands</h1><p>Each brand sets the name, logo, colour, closing call to action and price tiers on the report. Keep one for yourself and an unbranded one for agency work.</p></div></div>' +
      '<div class="grid g3">' + b.map((x, i) => '<div class="brand-card" style="animation-delay:' + (i * 0.05).toFixed(2) + 's">' +
        '<div class="swatch" style="background:linear-gradient(135deg,' + esc(x.accent) + ',#0a2540)">' + (x.logo ? '<img src="' + esc(x.logo) + '" alt="">' : '') + (x.id === state.settings.activeBrandId ? '<span class="active-tag">Default</span>' : '') + '</div>' +
        '<div class="body"><b style="color:var(--ink)">' + esc(x.label || x.name || 'Brand') + '</b><div class="small muted">' + esc(x.name ? 'Prepared by ' + x.name : 'No name on the report') + '</div>' +
        '<div class="row" style="margin-top:12px"><button class="btn sm" data-edit="' + esc(x.id) + '">Edit</button>' + (x.id !== state.settings.activeBrandId ? '<button class="btn sm ghost" data-default="' + esc(x.id) + '">Make default</button>' : '') + '</div></div></div>').join('') +
      '<button class="add-card" id="addBrand"><div style="text-align:center">' + icon('plus') + '<div style="font-weight:600;margin-top:6px">New brand</div></div></button></div></div>';
  };

  function brandEditor(brand) {
    const b = Object.assign({ id: '', label: '', name: '', tagline: '', logo: '', accent: '#635bff', ctaHeading: 'Want these fixed?', ctaText: '', ctaLinkLabel: '', ctaUrl: '', tiers: [] }, brand || {});
    const tiers = [0, 1, 2].map((i) => b.tiers[i] || { name: '', price: '', covers: '' });
    openOverlay('modal', '<h2>' + (b.id ? 'Edit brand' : 'New brand') + '</h2><p class="muted" style="margin:4px 0 18px">Shown in the report header and the closing box.</p>' +
      '<div class="grid g2"><div class="stack">' +
      '<div class="field"><label>Profile name</label><input class="input" data-f="label" value="' + esc(b.label) + '" placeholder="For example: My studio"></div>' +
      '<div class="field"><label>Name on the report</label><input class="input" data-f="name" value="' + esc(b.name) + '" placeholder="Leave empty for an unbranded report"></div>' +
      '<div class="field"><label>Tagline</label><input class="input" data-f="tagline" value="' + esc(b.tagline) + '" placeholder="Webflow developer"></div>' +
      '<div class="field"><label>Logo</label><div class="row"><button class="btn sm" id="pickLogo">' + icon('download') + 'Choose image</button>' + (b.logo ? '<button class="btn sm ghost" id="clearLogo">Remove</button>' : '') + '</div></div>' +
      '<div class="field"><label>Accent colour</label><div class="swatches">' + ACCENTS.map((c) => '<button data-accent="' + c + '" style="background:' + c + '" class="' + (c === b.accent ? 'on' : '') + '" aria-label="' + c + '"></button>').join('') +
      '<input type="color" id="accentPick" value="' + esc(b.accent) + '" style="width:28px;height:28px;border:0;padding:0;background:none;cursor:pointer" title="Custom colour"></div></div></div>' +
      '<div class="stack"><div class="preview-hero" id="pv" style="background:' + esc(b.accent) + ';--pv:' + esc(b.accent) + '"></div>' +
      '<div class="field"><label>Closing box heading</label><input class="input" data-f="ctaHeading" value="' + esc(b.ctaHeading) + '"></div>' +
      '<div class="field"><label>Closing box text</label><textarea class="input" rows="3" data-f="ctaText" placeholder="I fix Webflow layout and responsiveness issues …">' + esc(b.ctaText) + '</textarea></div>' +
      '<div class="grid g2"><div class="field"><label>Button label</label><input class="input" data-f="ctaLinkLabel" value="' + esc(b.ctaLinkLabel) + '"></div><div class="field"><label>Button link</label><input class="input" data-f="ctaUrl" value="' + esc(b.ctaUrl) + '" placeholder="https://"></div></div></div></div>' +
      '<div class="divider"></div><h3 style="font-size:15px">Price tiers <span class="muted small" style="font-weight:400">(optional, used for the quote suggestion)</span></h3>' +
      '<div class="tiers" style="margin-top:10px">' + tiers.map((t, i) => '<input class="input" data-tier="' + i + '" data-k="name" value="' + esc(t.name) + '" placeholder="' + ['Basic', 'Standard', 'Premium'][i] + '">' +
        '<input class="input" data-tier="' + i + '" data-k="price" value="' + esc(t.price) + '" placeholder="' + ['$30', '$100', '$300'][i] + '">' +
        '<input class="input" data-tier="' + i + '" data-k="covers" value="' + esc(t.covers) + '" placeholder="' + ['1 small issue', 'Up to 3 issues', 'Full site-wide fix'][i] + '">').join('') + '</div>' +
      '<div class="row" style="margin-top:22px">' + (b.id && state.settings.brands.length > 1 ? '<button class="btn danger ghost" id="delBrand">' + icon('trash') + 'Delete</button>' : '') +
      '<span class="spacer"></span><button class="btn" data-close>Cancel</button><button class="btn primary" id="saveBrand">Save brand</button></div>', (el) => {
      const draft = JSON.parse(JSON.stringify(b));
      const preview = () => {
        const pv = $('#pv', el);
        pv.style.background = 'linear-gradient(135deg,' + draft.accent + ',#0a2540 85%)';
        pv.style.setProperty('--pv', draft.accent);
        pv.innerHTML = (draft.logo ? '<img src="' + esc(draft.logo) + '" alt="">' : '') + '<div style="font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.8">Website QA report</div><div style="font-size:21px;font-weight:700;margin:2px 0 4px">client-site.com</div><div style="font-size:12px;opacity:.85">' + esc(draft.name ? 'Prepared by ' + draft.name + (draft.tagline ? ', ' + draft.tagline : '') : 'Unbranded') + '</div>';
      };
      $$('[data-f]', el).forEach((i) => i.addEventListener('input', () => { draft[i.dataset.f] = i.value; preview(); }));
      $$('[data-accent]', el).forEach((s) => s.addEventListener('click', () => {
        draft.accent = s.dataset.accent;
        $$('[data-accent]', el).forEach((x) => x.classList.toggle('on', x === s));
        $('#accentPick', el).value = draft.accent;
        preview();
      }));
      $('#accentPick', el).addEventListener('input', (e) => {
        draft.accent = e.target.value;
        $$('[data-accent]', el).forEach((x) => x.classList.remove('on'));
        preview();
      });
      $('#pickLogo', el).addEventListener('click', async () => {
        const uri = await call('dialog:logo');
        if (uri) { draft.logo = uri; preview(); }
      });
      const cl = $('#clearLogo', el);
      if (cl) cl.addEventListener('click', () => { draft.logo = ''; preview(); });
      $('#saveBrand', el).addEventListener('click', async () => {
        draft.tiers = [0, 1, 2].map((i) => ({
          name: $('[data-tier="' + i + '"][data-k="name"]', el).value.trim(),
          price: $('[data-tier="' + i + '"][data-k="price"]', el).value.trim(),
          covers: $('[data-tier="' + i + '"][data-k="covers"]', el).value.trim()
        })).filter((t) => t.name);
        if (!draft.label) draft.label = draft.name || 'Brand';
        state.settings = await call('brands:save', draft);
        closeOverlay();
        toast('Brand saved');
        if (route() === 'brands') render();
      });
      const del = $('#delBrand', el);
      if (del) del.addEventListener('click', async () => {
        if (!confirm('Delete this brand?')) return;
        state.settings = await call('brands:delete', b.id);
        closeOverlay();
        render();
      });
      preview();
    });
  }

  BIND.brands = (view) => {
    $('#addBrand').addEventListener('click', () => brandEditor(null));
    $$('[data-edit]', view).forEach((b) => b.addEventListener('click', () => brandEditor(state.settings.brands.find((x) => x.id === b.dataset.edit))));
    $$('[data-default]', view).forEach((b) => b.addEventListener('click', async () => {
      state.settings = await call('brands:activate', b.dataset.default);
      render();
    }));
  };

  VIEWS.settings = () => {
    const s = state.settings;
    const tog = (path, on) => '<label class="toggle"><input type="checkbox" data-set="' + path + '"' + (on ? ' checked' : '') + '><i></i></label>';
    const br = state.browsers;
    const bline = (name, val, extra) => '<div class="setting"><div><b>' + name + '</b><span>' + (val ? 'Ready' + (typeof val === 'string' ? ' · version ' + esc(val) : '') : 'Not installed') + '</span></div>' + (extra || (val ? '<span class="tag green">' + icon('check') + ' Ready</span>' : '')) + '</div>';
    return '<div class="page"><div class="page-head"><div><div class="eyebrow">Preferences</div><h1>Settings</h1></div></div>' +
      '<div class="grid g2" style="align-items:start"><div class="stack">' +
      '<div class="card"><h3>Reports</h3><div class="sub">Where finished reports are saved</div><div class="inline-form" style="margin-top:14px"><input class="input" readonly value="' + esc(s.reportsDir) + '"><button class="btn" id="pickDir">' + icon('folder') + 'Change</button></div></div>' +
      '<div class="card"><h3>AI review <span class="tag ai" style="margin-left:6px">Optional</span></h3><div class="sub">The app works fully without this. With your own Anthropic API key, Claude also looks at every screenshot, removes false alarms the rules can\'t judge, and writes the summary. You pay Anthropic directly for usage.</div>' +
      (s.ai.hasKey
        ? '<div class="setting" style="margin-top:8px"><div><b>API key saved</b><span>Stored encrypted by your operating system</span></div><div class="row"><button class="btn sm" id="testKey">Test</button><button class="btn sm ghost danger" id="clearKey">Remove</button></div></div>' +
          '<div class="setting"><div><b>Use AI review on new scans</b><span>Runs after the built-in review</span></div>' + tog('ai.enabled', s.ai.enabled) + '</div>' +
          '<div class="setting"><div><b>Model</b><span>Opus is the most thorough; Sonnet and Haiku cost less</span></div><select class="input" id="aiModel" style="width:200px"><option value="claude-opus-5-5">Claude Opus 5.5</option><option value="claude-sonnet-5-5">Claude Sonnet 5.5</option><option value="claude-haiku-5-5">Claude Haiku 5.5</option></select></div>'
        : '<div class="inline-form" style="margin-top:14px"><input class="input" type="password" id="aiKey" placeholder="sk-ant-..." autocomplete="off"><button class="btn primary" id="saveKey">Save key</button></div>' +
          '<div class="hint small muted" style="margin-top:8px">Create a key in the Anthropic Console (console.anthropic.com). ' + (state.info && !state.info.encryption ? '<b style="color:var(--high)">Secure storage is not available on this computer, so keys cannot be saved.</b>' : '') + '</div>') +
      '</div>' +
      '<div class="card"><h3>Browsers</h3><div class="sub">Scans use the Chrome or Edge already on this computer. Downloads are only needed if neither is installed, or for Safari testing.</div>' +
      (br ? bline('Google Chrome', br.chrome) + bline('Microsoft Edge', br.msedge) +
        bline('Chromium (downloaded)', br.chromium, br.chromium ? '' : '<button class="btn sm" data-install="chromium">' + icon('download') + 'Download</button>') +
        bline('Safari engine (WebKit)', br.webkit, br.webkit ? '' : '<button class="btn sm primary" data-install="webkit">' + icon('download') + 'Download (about 60 MB)</button>')
        : '<div class="muted small" style="padding:14px 0">Checking browsers …</div>') +
      '<div class="log" id="installLog" style="display:none;height:110px"></div></div>' +
      '</div><div class="stack">' +
      '<div class="card"><h3>Scan defaults</h3><div class="sub">The same switches appear above each scan</div>' +
      '<div class="setting" style="margin-top:6px"><div><b>Broken links</b><span>Check up to 280 links per site</span></div>' + tog('scan.links', s.scan.links) + '</div>' +
      '<div class="setting"><div><b>Safari engine</b><span>Adds a desktop and an iPhone-size pass in WebKit</span></div>' + tog('scan.webkit', s.scan.webkit) + '</div>' +
      '<div class="setting"><div><b>Clear cookie banners and pop-ups</b><span>Clicks the site\'s own accept or close button first</span></div>' + tog('scan.cookies', s.scan.cookies) + '</div>' +
      '<div class="setting"><div><b>Mobile menu test</b><span>Taps the menu button at phone sizes</span></div>' + tog('scan.menu', s.scan.menu) + '</div>' +
      '<div class="setting"><div><b>Accessibility (WCAG 2.1 AA)</b><span>Automated axe-core rules</span></div>' + tog('scan.a11y', s.scan.a11y) + '</div>' +
      '<div class="setting"><div><b>PDF report</b><span>Also save report.pdf</span></div>' + tog('scan.pdf', s.scan.pdf) + '</div></div>' +
      '<div class="card"><h3>App</h3>' +
      '<div class="setting" style="margin-top:6px"><div><b>Start when the computer starts</b><span>Opens hidden in the tray so monitors keep running</span></div>' + tog('app.startAtLogin', s.app.startAtLogin) + '</div>' +
      '<div class="setting"><div><b>Keep running in the tray</b><span>Closing the window keeps monitors and scans going</span></div>' + tog('app.closeToTray', s.app.closeToTray) + '</div>' +
      '<div class="setting"><div><b>Reduce motion</b><span>Turn off animations</span></div>' + tog('app.reducedMotion', s.app.reducedMotion) + '</div>' +
      '<div class="setting"><div><b>Automatic updates</b><span id="updLine">Version ' + esc(state.info ? state.info.version : '') + '</span></div><div class="row">' + tog('app.autoUpdate', s.app.autoUpdate) + '<button class="btn sm" id="checkUpd">Check now</button></div></div></div>' +
      '<div class="card"><h3>Use it responsibly</h3><p class="muted small" style="margin:6px 0 0">Only scan sites whose owner asked for an audit or that you are quoting for. Scans load pages like a normal visitor and check up to 280 links, at most 6 at a time.</p></div>' +
      '</div></div></div>';
  };

  BIND.settings = async (view) => {
    $$('[data-set]', view).forEach((t) => t.addEventListener('change', async () => {
      const [group, key] = t.dataset.set.split('.');
      const patch = { [group]: Object.assign({}, state.settings[group], { [key]: t.checked }) };
      if (group === 'ai') patch.ai = { enabled: t.checked };
      state.settings = await call('settings:save', patch);
      if (key === 'reducedMotion') document.body.classList.toggle('reduce-motion', t.checked);
      if (key === 'webkit' && t.checked) checkWebkit();
    }));
    $('#pickDir').addEventListener('click', async () => {
      const dir = await call('dialog:folder');
      if (!dir) return;
      state.settings = await call('settings:save', { reportsDir: dir });
      await refreshReports();
      render();
    });
    const saveKey = $('#saveKey');
    if (saveKey) saveKey.addEventListener('click', async () => {
      state.settings = await call('ai:setKey', $('#aiKey').value);
      toast('API key saved securely');
      render();
    });
    const clearKey = $('#clearKey');
    if (clearKey) clearKey.addEventListener('click', async () => {
      state.settings = await call('ai:clearKey');
      render();
    });
    const testKey = $('#testKey');
    if (testKey) testKey.addEventListener('click', async () => {
      testKey.disabled = true;
      testKey.textContent = 'Testing …';
      const r = await call('ai:test');
      testKey.disabled = false;
      testKey.textContent = 'Test';
      if (r.ok) toast('The key works (' + r.model + ')');
      else toast(r.error, 'error');
    });
    const model = $('#aiModel');
    if (model) {
      model.value = state.settings.ai.model;
      model.addEventListener('change', async () => { state.settings = await call('settings:save', { ai: { model: model.value } }); });
    }
    $('#checkUpd').addEventListener('click', async () => {
      const r = await call('updates:check');
      $('#updLine').textContent = r.state === 'latest' ? 'You have the latest version' : r.state === 'available' ? 'Version ' + r.version + ' is downloading' : (r.message || 'Could not check for updates');
    });
    $$('[data-install]', view).forEach((b) => b.addEventListener('click', async () => {
      const type = b.dataset.install;
      b.disabled = true;
      b.textContent = 'Downloading …';
      const log = $('#installLog');
      log.style.display = 'block';
      log.innerHTML = '';
      try {
        await call('browsers:install', type);
        toast((type === 'webkit' ? 'Safari engine' : 'Chromium') + ' is ready');
        state.browsers = await call('browsers:detect');
        render();
      } catch (e) {
        b.disabled = false;
        b.textContent = 'Try again';
      }
    }));
    if (!state.browsers) {
      state.browsers = await call('browsers:detect');
      if (route() === 'settings') render();
    }
  };

  // ---------- Onboarding ----------
  function onboarding() {
    const root = $('#overlay');
    let step = 0;
    const draft = { label: 'My brand', name: '', tagline: '', accent: '#635bff', ctaHeading: 'Want these fixed?', ctaText: '', ctaLinkLabel: '', ctaUrl: '', logo: '' };
    let grad = null;
    const draw = () => {
      const dots = '<div class="steps-dots">' + [0, 1, 2].map((i) => '<i class="' + (i <= step ? 'on' : '') + '"></i>').join('') + '</div>';
      let body = '';
      if (step === 0) {
        body = '<div class="eyebrow">Welcome</div><h1>Website QA reports your clients will actually read.</h1>' +
          '<p class="muted" style="margin:10px 0 0;font-size:15px">Breakpoint opens a site in real browsers at every breakpoint, finds what\'s broken, removes false alarms and writes the report for you.</p>' +
          '<div class="feature-list">' + [['layers', '7 screen sizes + Safari\'s engine'], ['phone', 'Mobile menu and tap targets'], ['shield', 'Accessibility (WCAG 2.1 AA)'], ['compare', 'Before / after proof of work'], ['monitor', 'Scheduled monitors'], ['lock', 'Works offline, no account needed']]
            .map(([ic, t]) => '<div>' + icon(ic) + '<span>' + t + '</span></div>').join('') + '</div>' +
          '<div class="row" style="margin-top:24px"><span class="spacer"></span><button class="btn primary lg" data-next>Get started ' + icon('arrow', 'arrow') + '</button></div>';
      } else if (step === 1) {
        body = '<div class="eyebrow">Your brand</div><h1>Whose name goes on the reports?</h1><p class="muted" style="margin:8px 0 18px">You can add more brands later, or skip to keep reports unbranded.</p>' +
          '<div class="grid g2"><div class="field"><label>Your name or studio</label><input class="input" data-f="name" placeholder="Studio name"></div><div class="field"><label>Tagline</label><input class="input" data-f="tagline" placeholder="Webflow developer"></div></div>' +
          '<div class="field" style="margin-top:12px"><label>Closing box text</label><input class="input" data-f="ctaText" placeholder="I fix Webflow layout, responsiveness and CMS issues."></div>' +
          '<div class="grid g2" style="margin-top:12px"><div class="field"><label>Button label</label><input class="input" data-f="ctaLinkLabel" placeholder="See my services"></div><div class="field"><label>Button link</label><input class="input" data-f="ctaUrl" placeholder="https://"></div></div>' +
          '<div class="field" style="margin-top:12px"><label>Accent colour</label><div class="swatches">' + ACCENTS.map((c) => '<button data-accent="' + c + '" style="background:' + c + '" class="' + (c === draft.accent ? 'on' : '') + '"></button>').join('') + '</div></div>' +
          '<div class="row" style="margin-top:24px"><button class="btn ghost" data-skip>Skip, keep reports unbranded</button><span class="spacer"></span><button class="btn primary lg" data-next>Continue ' + icon('arrow', 'arrow') + '</button></div>';
      } else {
        body = '<div class="eyebrow">Ready</div><h1>You\'re set.</h1><p class="muted" style="margin:10px 0 0;font-size:15px">Paste any site address on the next screen to run your first scan. Add an Anthropic API key in Settings if you want Claude to review screenshots too. It\'s optional.</p>' +
          '<div class="row" style="margin-top:26px"><span class="spacer"></span><button class="btn primary lg" data-done>Run my first scan ' + icon('arrow', 'arrow') + '</button></div>';
      }
      const card = $('.onboard-card', root);
      if (card) {
        card.innerHTML = dots + body;
        card.style.animation = 'none';
        void card.offsetWidth;
        card.style.animation = '';
      }
      $$('[data-f]', root).forEach((i) => {
        i.value = draft[i.dataset.f] || '';
        i.addEventListener('input', () => { draft[i.dataset.f] = i.value; });
      });
      $$('[data-accent]', root).forEach((s) => s.addEventListener('click', () => {
        draft.accent = s.dataset.accent;
        $$('[data-accent]', root).forEach((x) => x.classList.toggle('on', x === s));
      }));
      const next = $('[data-next]', root);
      if (next) next.addEventListener('click', async () => {
        if (step === 1 && draft.name.trim()) {
          draft.label = draft.name.trim();
          state.settings = await call('brands:save', Object.assign({}, draft, { makeActive: true }));
        }
        step++;
        draw();
      });
      const skip = $('[data-skip]', root);
      if (skip) skip.addEventListener('click', () => { step = 2; draw(); });
      const done = $('[data-done]', root);
      if (done) done.addEventListener('click', async () => {
        state.settings = await call('settings:save', { onboarded: true });
        if (grad) grad.destroy();
        root.innerHTML = '';
        location.hash = '#scan';
        render();
      });
    };
    root.innerHTML = '<div class="onboard"><div class="hero-bg"></div><div class="onboard-card"></div></div>';
    grad = window.MeshGradient.mount($('.onboard .hero-bg', root));
    draw();
  }

  // ---------- Events from the app ----------
  function onJobs(list) {
    const before = new Map(state.jobs.map((j) => [j.id, j.status]));
    state.jobs = list;
    updateActivity();
    for (const j of list) {
      const was = before.get(j.id);
      if (was && was !== j.status && (j.status === 'done' || j.status === 'failed' || j.status === 'cancelled')) {
        if (j.status === 'done') {
          refreshReports().then(() => {
            if (['scan', 'batch', 'reports'].includes(route())) render();
          });
          if (j.id !== state.focusJob && !j.monitorId && !j.batchId) toast('Scan finished: ' + hostOf(j.url));
        } else if (j.status === 'failed' && j.id !== state.focusJob) toast('Scan failed: ' + hostOf(j.url) + '. ' + j.error, 'error');
        if (j.id === state.focusJob && route() === 'scan') render();
        (j.warnings || []).forEach((w) => toast(w, 'error'));
      }
    }
    if (route() === 'batch') {
      const ta = $('#batchUrls');
      const keep = ta ? ta.value : '';
      render();
      if (keep && $('#batchUrls')) $('#batchUrls').value = keep;
    }
    if (route() === 'scan') {
      const focus = list.find((j) => j.id === state.focusJob);
      if (focus && focus.status === 'running' && !$('#live')) render();
    }
  }

  function onJobEvent(msg) {
    const j = state.jobs.find((x) => x.id === msg.id);
    const e = msg.event;
    if (e.type === 'log') {
      logs[msg.id] = (logs[msg.id] || []).concat([e.text]).slice(-250);
      const live = $('#live');
      if (live && live.dataset.job === msg.id) {
        const box = $('[data-log]', live);
        box.insertAdjacentHTML('beforeend', logLine(e.text));
        while (box.children.length > 250) box.firstChild.remove();
        box.scrollTop = box.scrollHeight;
      }
    }
    if (!j) return;
    j.progress = msg.progress;
    if (e.type === 'plan') j.plan = { pages: e.pages, runs: e.runs };
    if (e.type === 'step') j.steps = Object.assign({}, j.steps, { [e.engine + ':' + e.width + ':' + e.pageIndex]: e.state });
    updateLive(j);
    updateActivity();
  }

  // ---------- Start ----------
  async function init() {
    buildNav();
    [state.settings, state.info, state.jobs, state.reports] = await Promise.all([
      bp.invoke('settings:get'), bp.invoke('app:info'), bp.invoke('jobs:list'), bp.invoke('reports:list')
    ]);
    if (bp.platform === 'darwin') document.body.classList.add('mac');
    document.body.classList.toggle('reduce-motion', !!state.settings.app.reducedMotion);
    $('#version').textContent = 'v' + state.info.version;
    bp.on('jobs:update', onJobs);
    bp.on('jobs:event', onJobEvent);
    bp.on('nav', (hash) => { location.hash = hash; });
    bp.on('monitors:update', (mons) => {
      state.settings.monitors = mons;
      if (route() === 'monitors') render();
    });
    bp.on('browsers:log', (m) => {
      const log = $('#installLog');
      if (log) {
        log.insertAdjacentHTML('beforeend', '<div>' + esc(m.text) + '</div>');
        log.scrollTop = log.scrollHeight;
      }
    });
    bp.on('updates:status', (u) => {
      const note = $('#updateNote');
      if (u.state === 'ready') {
        note.innerHTML = '<a href="#" id="installUpd" style="color:#9b95ff">Restart to update</a>';
        $('#installUpd').addEventListener('click', (e) => { e.preventDefault(); bp.invoke('updates:install'); });
      } else if (u.state === 'downloading') note.textContent = 'Updating ' + u.percent + '%';
    });
    window.addEventListener('hashchange', render);
    window.addEventListener('resize', moveIndicator);
    updateActivity();
    render();
    if (!state.settings.onboarded) onboarding();
  }

  init();
})();
