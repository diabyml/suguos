import { readFileSync } from 'node:fs';

const main = readFileSync('apps/sugu-business-desktop/src/main.ts', 'utf8');
const preload = readFileSync('apps/sugu-business-desktop/src/preload.ts', 'utf8');
const html = readFileSync('apps/sugu-business-desktop/index.html', 'utf8');

const requiredMainSettings = [
  'contextIsolation: true',
  'nodeIntegration: false',
  'sandbox: true',
  'webSecurity: true',
  "will-navigate",
  'setWindowOpenHandler',
];

for (const setting of requiredMainSettings) {
  if (!main.includes(setting)) throw new Error(`Missing Electron security setting: ${setting}`);
}

if (!preload.includes('contextBridge.exposeInMainWorld')) {
  throw new Error('The renderer API must be exposed through contextBridge');
}
if (preload.includes('ipcRenderer')) {
  throw new Error('The Milestone 0 preload must not expose raw IPC');
}
if (!html.includes('Content-Security-Policy')) {
  throw new Error('The Electron renderer must define a Content Security Policy');
}

console.log('Electron security assertions passed');
