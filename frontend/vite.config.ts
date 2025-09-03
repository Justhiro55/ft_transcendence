import { defineConfig } from 'vite';
import tsconfigPaths from 'vite-tsconfig-paths';
import tailwindcss from '@tailwindcss/vite';
import fs from 'fs';

export default defineConfig({
  plugins: [
    tsconfigPaths(),
    tailwindcss(),
  ],
  server: {
    port: 3000,
    host: '0.0.0.0',
    // https: {
    //   key: fs.readFileSync('/app/certs/server.key'),
    //   cert: fs.readFileSync('/app/certs/server.crt')
    // }
  },
});
