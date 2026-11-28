// The only bridge between the window and the app. The window gets a small, fixed set of
// commands and never sees Node.js, the file system or the stored API key.
const { contextBridge, ipcRenderer } = require('electron');

const INVOKE = new Set([
  'settings:get', 'settings:save', 'brands:save', 'brands:delete', 'brands:activate',
  'dialog:folder', 'dialog:logo', 'jobs:start', 'jobs:cancel', 'jobs:list', 'jobs:clear',
  'reports:list', 'reports:detail', 'reports:open', 'reports:view', 'reports:delete', 'reports:compare', 'reports:rereview',
  'browsers:detect', 'browsers:install', 'ai:setKey', 'ai:clearKey', 'ai:test',
  'monitors:save', 'monitors:delete', 'monitors:run', 'app:info', 'app:external', 'app:clipboard', 'updates:check', 'updates:install'
]);
const EVENTS = new Set(['jobs:update', 'jobs:event', 'browsers:log', 'monitors:update', 'updates:status', 'nav']);

contextBridge.exposeInMainWorld('bp', {
  invoke: (channel, ...args) => {
    if (!INVOKE.has(channel)) return Promise.reject(new Error('Blocked channel ' + channel));
    return ipcRenderer.invoke(channel, ...args);
  },
  on: (channel, fn) => {
    if (!EVENTS.has(channel)) return () => {};
    const handler = (_e, payload) => fn(payload);
    ipcRenderer.on(channel, handler);
    return () => ipcRenderer.removeListener(channel, handler);
  },
  platform: process.platform
});
