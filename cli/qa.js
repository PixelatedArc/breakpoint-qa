#!/usr/bin/env node
// Breakpoint QA from the command line. Uses the same settings, brands and reports folder as the app.
//
//   breakpoint-qa <url> [<url> ...] [options]
//   breakpoint-qa render <report-folder> [--no-pdf]
//   breakpoint-qa compare <before-folder> <after-folder>
//   breakpoint-qa list
//   breakpoint-qa install-browser <chromium|webkit>
const path = require('path');
const settings = require('../engine/settings');
const { runJob, compareReports } = require('../engine/pipeline');
const { render } = require('../engine/render');
const history = require('../engine/history');
const { install } = require('../engine/browser');

const USAGE = `Breakpoint QA: responsive QA reports for live websites

Usage:
  breakpoint-qa <url> [<url> ...] [options]     scan one or more sites
  breakpoint-qa render <folder> [--no-pdf]       rebuild a report after editing review.json
  breakpoint-qa compare <before> <after>         add a before/after section to <after>
  breakpoint-qa list                             list past reports
  breakpoint-qa install-browser <chromium|webkit>

Options:
  --pages N            pages per site (default from settings, 5)
  --out <folder>       where to save (single site only)
  --brand <id>         brand profile to use (see the app's Brands screen)
  --password <pw>      site password for password-protected Webflow sites
  --compare <folder>   compare with an earlier report; use "last" for the latest of the same site
  --webkit             also test in Safari's engine (WebKit)
  --ai                 add an AI review with Claude (needs ANTHROPIC_API_KEY)
  --no-links --no-pdf --no-cookies --no-menu --no-a11y
`;

function parseArgs(argv) {
  const a = { flags: {}, pos: [] };
  const withValue = new Set(['pages', 'out', 'brand', 'password', 'compare']);
  for (let i = 0; i < argv.length; i++) {
    const v = argv[i];
    if (v.startsWith('--')) {
      const k = v.slice(2);
      if (withValue.has(k)) a.flags[k] = argv[++i];
      else a.flags[k] = true;
    } else a.pos.push(v);
  }
  return a;
}

async function main() {
  const { flags, pos } = parseArgs(process.argv.slice(2));
  const s = settings.load();
  if (!pos.length || flags.help) {
    console.log(USAGE);
    process.exit(pos.length ? 0 : 1);
  }
  if (pos[0] === 'render') {
    const r = await render(pos[1], { pdf: !flags['no-pdf'] });
    console.log('Report: ' + r.html + (r.pdf ? '\nPDF:    ' + r.pdf : ''));
    return;
  }
  if (pos[0] === 'compare') {
    const c = await compareReports(path.resolve(pos[1]), path.resolve(pos[2]), {});
    console.log('Score ' + c.baseline.score + ' -> ' + c.current.score + ' · fixed ' + c.fixed.length + ' · still open ' + c.remaining.length + ' · new ' + c.added.length);
    return;
  }
  if (pos[0] === 'list') {
    for (const r of history.list(s.reportsDir)) {
      console.log(String(r.score).padStart(3) + '  ' + r.scannedAt.slice(0, 16).replace('T', ' ') + '  ' + r.host.padEnd(32) + ' H' + r.counts.high + ' M' + r.counts.medium + ' L' + r.counts.low + '  ' + r.folder);
    }
    return;
  }
  if (pos[0] === 'install-browser') {
    await install(pos[1] || 'chromium', (l) => console.log(l));
    return;
  }

  const brand = settings.brandById(s, flags.brand || s.activeBrandId);
  for (const url of pos) {
    console.log('\n' + url);
    const job = {
      url, reportsDir: s.reportsDir, outDir: pos.length === 1 ? flags.out : undefined, password: flags.password, brand,
      baselineDir: flags.compare === 'last' ? 'auto' : flags.compare ? path.resolve(flags.compare) : null,
      ai: flags.ai ? { enabled: true, model: s.ai.model } : null,
      options: {
        maxPages: flags.pages ? parseInt(flags.pages, 10) : s.scan.maxPages,
        links: !flags['no-links'] && s.scan.links, pdf: !flags['no-pdf'] && s.scan.pdf, webkit: !!flags.webkit || s.scan.webkit,
        cookies: !flags['no-cookies'] && s.scan.cookies, menu: !flags['no-menu'] && s.scan.menu, a11y: !flags['no-a11y'] && s.scan.a11y
      }
    };
    try {
      const r = await runJob(job, {
        onProgress: (e) => {
          if (e.type === 'log') console.log(e.text);
          if (e.type === 'warn') console.log('Warning: ' + e.text);
        }
      });
      console.log('\nResult for ' + r.url);
      console.log('  QA score ' + r.score + '/100   High ' + r.counts.high + '   Medium ' + r.counts.medium + '   Low ' + r.counts.low +
        '   (' + (r.reviewedBy === 'ai' ? 'AI review' : 'built-in review') + ', ' + r.dismissed + ' dismissed)');
      if (r.invalid) console.log('  Warning: ' + r.invalid);
      if (r.comparison) console.log('  Compared with ' + r.comparison.baseline.folder + ': fixed ' + r.comparison.fixed + ', still open ' + r.comparison.remaining + ', new ' + r.comparison.added);
      console.log('  Report: ' + r.html);
      if (r.pdf) console.log('  PDF:    ' + r.pdf);
      if (r.message) console.log('\nDraft message:\n' + r.message);
      if (r.quote) console.log('\nSuggested quote: ' + r.quote.tier + ' (' + r.quote.price + '). ' + r.quote.why);
    } catch (e) {
      console.error('\nError: ' + e.message);
      process.exitCode = 1;
    }
  }
}

main().catch((e) => {
  console.error('\nError: ' + e.message);
  process.exit(1);
});
