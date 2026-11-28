// Background process for everything heavy (scans, reports, browser downloads), so the window
// stays smooth. Started by the main process with utilityProcess.fork, one task per process.
const { runJob, compareReports, rereview } = require('../engine/pipeline');
const { detect, install } = require('../engine/browser');
const { testKey, friendlyError } = require('../engine/ai-review');

const port = process.parentPort;
let stop = false;

const send = (msg) => port.postMessage(msg);

port.on('message', async (e) => {
  const msg = e.data || {};
  if (msg.type === 'stop') {
    stop = true;
    return;
  }
  if (msg.type !== 'task') return;
  const onProgress = (event) => send({ type: 'event', event });
  try {
    let result;
    switch (msg.task) {
      case 'scan':
        result = await runJob(msg.args, { onProgress, shouldStop: () => stop });
        break;
      case 'compare':
        result = await compareReports(msg.args.baselineDir, msg.args.currentDir, { brand: msg.args.brand, pdf: msg.args.pdf });
        break;
      case 'rereview':
        result = await rereview(msg.args.dir, msg.args.job, { onProgress });
        break;
      case 'detect-browsers':
        result = await detect();
        break;
      case 'install-browser':
        result = await install(msg.args.type, (line) => send({ type: 'event', event: { type: 'log', text: line } }));
        break;
      case 'test-key':
        try {
          result = await testKey(msg.args.apiKey, msg.args.model);
        } catch (err) {
          result = { ok: false, error: friendlyError(err) };
        }
        break;
      default:
        throw new Error('Unknown task ' + msg.task);
    }
    send({ type: 'done', result });
  } catch (err) {
    send({ type: 'error', message: err.message || String(err), code: err.code || '' });
  }
});
