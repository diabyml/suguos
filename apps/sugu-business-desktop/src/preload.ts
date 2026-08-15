import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('sugu', Object.freeze({
  platform: process.platform,
  app: 'Sugu Business',
}));
