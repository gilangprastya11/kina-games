import { defineConfig } from 'vite';
import { earlyDownloads } from './tools/build/early-downloads.js';
import { filesVersion } from './tools/build/files-version.js';
import { offlineFiles } from './tools/build/offline-files.js';

export default defineConfig(({ command }) => {
  const version = command === 'build' ? filesVersion() : 'dev';
  return {
    base: './', // works at a domain root or inside a sub-folder
    plugins: [earlyDownloads(version), offlineFiles(version)],
    define: { 'import.meta.env.VITE_FILES': JSON.stringify(version) },
    build: { target: 'es2022', chunkSizeWarningLimit: 900 },
    server: { port: 5199, strictPort: true },
    preview: { port: 5198, strictPort: true },
    test: { include: ['tests/*.test.js'] },
  };
});
