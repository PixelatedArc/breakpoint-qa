// Optional AI review with Claude. Only runs when the user adds their own Anthropic API key.
// Claude looks at the findings and the screenshots, dismisses false alarms, writes the client
// summary and the message to the site owner. The built-in reviewer still runs first, so the app
// works fully without this.
const fs = require('fs');
const path = require('path');
const AnthropicModule = require('@anthropic-ai/sdk');

const Anthropic = AnthropicModule.default || AnthropicModule;

const DEFAULT_MODEL = 'claude-opus-5-5';
const MAX_IMAGES = 24;

const SYSTEM = `You review the output of an automated website QA scanner before the report goes to a site owner.
The scanner measured the page in real browsers at several screen sizes. You get its findings and screenshots.

Rules:
- Never invent a finding. Only judge the findings you are given.
- Dismiss a finding only when the screenshot or the data clearly shows it is intended design or harmless (for example decorative background text behind a heading, a decorative image, console messages from third-party ad or analytics scripts). Give a short reason.
- If you cannot tell from the screenshot, keep the finding and add a note saying it needs a hands-on check.
- Change severity only with a clear reason (a 2px sideways overflow from an invisible element can be low).
- If the first-screen screenshots show a bot-check, cookie wall or error page instead of the site, set valid to false and explain.
- Problems you notice in screenshots that the scanner did not report go in seenNotMeasured, never in the findings.
- summary: two short paragraphs separated by a blank line, plain language, for the site owner. Start with what works, then the most important problems and what they cost visitors. No jargon, no selling.
- message: a draft message to the site owner under 90 words naming the 2 or 3 most important findings and offering to fix them. No email addresses, phone numbers or links.`;

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['valid', 'invalidReason', 'summary', 'dismiss', 'severity', 'notes', 'seenNotMeasured', 'message'],
  properties: {
    valid: { type: 'boolean' },
    invalidReason: { type: 'string' },
    summary: { type: 'string' },
    dismiss: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'reason'], properties: { id: { type: 'string' }, reason: { type: 'string' } } } },
    severity: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'level', 'reason'], properties: { id: { type: 'string' }, level: { type: 'string', enum: ['high', 'medium', 'low'] }, reason: { type: 'string' } } } },
    notes: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['id', 'note'], properties: { id: { type: 'string' }, note: { type: 'string' } } } },
    seenNotMeasured: { type: 'array', items: { type: 'string' } },
    message: { type: 'string' }
  }
};

function imageBlock(file) {
  return { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: fs.readFileSync(file).toString('base64') } };
}

function buildContent(data, dir) {
  const groups = data.groups.map((g) => ({
    id: g.id, check: g.check, severity: g.severity, title: g.title, verify: g.verify, safariOnly: g.safariOnly,
    pages: g.pages, viewports: g.viewports, webkitViewports: g.webkitViewports, details: (g.details || []).slice(0, 4),
    elements: (g.elements || []).slice(0, 5).map((e) => ({ selector: e.selector, text: e.text, note: e.note, url: e.url })), count: g.count
  }));
  const content = [{
    type: 'text',
    text: 'Site: ' + data.url + '\nWebflow site: ' + (data.isWebflow ? 'yes' : 'not detected') + (data.staging ? ' (webflow.io staging address)' : '') +
      '\nPages: ' + data.pages.map((p) => p.url).join(', ') + '\nScreen widths: ' + data.viewports.map((v) => v.width).join(', ') +
      (data.webkit ? '\nAlso tested in Safari\'s engine at ' + data.webkitViewports.map((v) => v.width).join(', ') : '') +
      '\n\nFindings (JSON):\n' + JSON.stringify(groups)
  }];
  let used = 0;
  const add = (file, label) => {
    if (used >= MAX_IMAGES) return;
    const full = path.join(dir, file);
    if (!fs.existsSync(full)) return;
    content.push({ type: 'text', text: label });
    content.push(imageBlock(full));
    used++;
  };
  const folds = (data.folds || []).filter((f) => f.pageIndex === 0);
  const pickFold = (w, engine) => folds.find((f) => f.width === w && (f.engine || 'chromium') === engine);
  [[1440, 'chromium'], [375, 'chromium'], [390, 'webkit']].forEach(([w, e]) => {
    const f = pickFold(w, e);
    if (f) add(f.file, 'First screen of the home page at ' + w + 'px' + (e === 'webkit' ? ' (Safari engine)' : '') + ':');
  });
  for (const g of data.groups) for (const e of g.evidence || []) add(e.file, 'Evidence for ' + g.id + ' (' + g.title + '), ' + e.caption + ':');
  return content;
}

async function aiReview(data, dir, opts) {
  const client = new Anthropic(opts.apiKey ? { apiKey: opts.apiKey } : {});
  const response = await client.beta.messages.create({
    model: opts.model || DEFAULT_MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    thinking: { type: 'adaptive' },
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: SCHEMA } },
    system: SYSTEM,
    messages: [{ role: 'user', content: buildContent(data, dir) }]
  });
  if (response.stop_reason === 'refusal') throw new Error('The AI review declined this request. The built-in review is used instead.');
  if (response.stop_reason === 'max_tokens') throw new Error('The AI review was cut off. The built-in review is used instead.');
  const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
  let out;
  try {
    out = JSON.parse(text);
  } catch (e) {
    throw new Error('The AI review returned an unreadable answer. The built-in review is used instead.');
  }
  const ids = new Set(data.groups.map((g) => g.id));
  return {
    reviewed: true,
    by: 'ai',
    model: response.model,
    summary: out.summary,
    dismiss: out.dismiss.filter((d) => ids.has(d.id)),
    severity: Object.fromEntries(out.severity.filter((s) => ids.has(s.id)).map((s) => [s.id, s.level])),
    notes: Object.fromEntries(out.notes.filter((n) => ids.has(n.id)).map((n) => [n.id, n.note])),
    seenNotMeasured: out.seenNotMeasured,
    message: out.message,
    invalid: out.valid ? '' : out.invalidReason || 'The screenshots do not show the real site.',
    usage: response.usage ? { input: response.usage.input_tokens, output: response.usage.output_tokens } : null
  };
}

// A tiny request to confirm that the key works.
async function testKey(apiKey, model) {
  const client = new Anthropic({ apiKey });
  const r = await client.messages.create({
    model: model || DEFAULT_MODEL,
    max_tokens: 64,
    output_config: { effort: 'low' },
    messages: [{ role: 'user', content: 'Reply with the single word: ready' }]
  });
  return { ok: true, model: r.model };
}

function friendlyError(e) {
  if (e instanceof Anthropic.AuthenticationError) return 'The API key was not accepted. Check it in Settings > AI review.';
  if (e instanceof Anthropic.PermissionDeniedError) return 'This API key does not have access to the selected model.';
  if (e instanceof Anthropic.NotFoundError) return 'The selected model was not found for this API key.';
  if (e instanceof Anthropic.RateLimitError) return 'The AI service is busy (rate limited). Try again in a minute.';
  if (e instanceof Anthropic.APIConnectionError) return 'Could not reach the AI service. Check the internet connection.';
  if (e instanceof Anthropic.APIError) return 'AI service error ' + (e.status || '') + ': ' + e.message;
  return e.message || String(e);
}

module.exports = { aiReview, testKey, friendlyError, DEFAULT_MODEL };
