// One full job: scan, built-in review, optional AI review, optional comparison, report files.
// Used by the desktop app (in a background process) and by the command line.
const fs = require('fs');
const path = require('path');
const { scan, bareHost } = require('./scanner');
const { render } = require('./render');
const { autoReview, mergeReviews } = require('./reviewer');
const { aiReview, friendlyError } = require('./ai-review');
const { compare, saveCompare } = require('./compare');
const history = require('./history');

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return null;
  }
}

// Finds the most recent earlier report of the same site.
function latestFor(reportsDir, url, excludeDir) {
  let host;
  try {
    host = bareHost(new URL(/^https?:/i.test(url) ? url : 'https://' + url).host);
  } catch (e) {
    return null;
  }
  const match = history.list(reportsDir).find((r) => r.host && bareHost(r.host) === host && path.resolve(r.dir) !== path.resolve(excludeDir || ''));
  return match ? match.dir : null;
}

// Reviews a finished scan: built-in rules always, then AI when a key is given.
async function review(dir, job, emit) {
  const data = readJson(path.join(dir, 'findings.json'));
  const builtIn = autoReview(data, job.brand);
  let final = builtIn;
  if (job.ai && job.ai.enabled && (job.ai.apiKey || process.env.ANTHROPIC_API_KEY)) {
    emit({ type: 'phase', phase: 'ai' });
    emit({ type: 'log', text: 'AI review: Claude is checking the screenshots ...' });
    try {
      const ai = await aiReview(data, dir, { apiKey: job.ai.apiKey, model: job.ai.model });
      final = mergeReviews(builtIn, ai);
      // The AI decides dismissals by looking at screenshots, so it can also keep something the rules removed.
      final.dismiss = ai.dismiss.concat(builtIn.dismiss.filter((d) => !ai.dismiss.some((x) => x.id === d.id) && /staging|third-party|tracking/i.test(d.reason)));
      final.quote = builtIn.quote;
      emit({ type: 'log', text: 'AI review done.' });
    } catch (e) {
      emit({ type: 'warn', text: friendlyError(e) });
    }
  }
  fs.writeFileSync(path.join(dir, 'review.json'), JSON.stringify(final, null, 2));
  return final;
}

async function runJob(job, hooks) {
  hooks = hooks || {};
  const emit = (e) => { try { if (hooks.onProgress) hooks.onProgress(e); } catch (err) { /* ignore */ } };
  const reportsDir = job.reportsDir;
  let baseline = job.baselineDir === 'auto' ? latestFor(reportsDir, job.url) : job.baselineDir || null;

  const dir = await scan(Object.assign({}, job.options, {
    url: job.url, password: job.password, reportsDir, outDir: job.outDir,
    onProgress: emit, shouldStop: hooks.shouldStop
  }));
  fs.writeFileSync(path.join(dir, 'job.json'), JSON.stringify({ brandId: job.brand ? job.brand.id : '', monitorId: job.monitorId || '', createdAt: new Date().toISOString() }, null, 2));

  emit({ type: 'phase', phase: 'review' });
  const rev = await review(dir, job, emit);

  let comparison = null;
  if (baseline && fs.existsSync(path.join(baseline, 'findings.json'))) {
    comparison = compare(baseline, dir);
    saveCompare(dir, comparison);
  }

  emit({ type: 'phase', phase: 'report' });
  emit({ type: 'log', text: 'Building the report ...' });
  const result = await render(dir, { brand: job.brand, pdf: job.options.pdf !== false, browserChannel: job.options.browserChannel });
  return Object.assign(result, {
    message: rev.message, quote: rev.quote, seenNotMeasured: rev.seenNotMeasured || [], invalid: rev.invalid || '',
    comparison: comparison ? { baseline: comparison.baseline, fixed: comparison.fixed.length, remaining: comparison.remaining.length, added: comparison.added.length } : null
  });
}

// Compares an existing report with an earlier one and rebuilds its report files.
async function compareReports(baselineDir, currentDir, opts) {
  const c = compare(baselineDir, currentDir);
  saveCompare(currentDir, c);
  await render(currentDir, { pdf: opts && opts.pdf !== false, brand: opts && opts.brand });
  return c;
}

// Re-runs the review on an existing report (for example after adding an API key) and rebuilds it.
async function rereview(dir, job, hooks) {
  const emit = (e) => { try { if (hooks && hooks.onProgress) hooks.onProgress(e); } catch (err) { /* ignore */ } };
  const rev = await review(dir, job, emit);
  const result = await render(dir, { brand: job.brand, pdf: job.pdf !== false });
  return Object.assign(result, { message: rev.message, quote: rev.quote, seenNotMeasured: rev.seenNotMeasured || [], invalid: rev.invalid || '' });
}

module.exports = { runJob, compareReports, rereview, latestFor };
