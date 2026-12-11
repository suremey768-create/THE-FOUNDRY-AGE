import { defineConfig } from 'vite';

export default defineConfig({
  // Allow LAN access so physical phones can load the dev server during
  // on-device testing (see docs/development/TASK_LOG.md, TFA-003).
  server: {
    host: true,
  },
  build: {
    target: 'es2022',
  },
});
