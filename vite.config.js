import { defineConfig } from 'vite';

// Pre-empaquetar three al arrancar, para que el navegador no pida una versión vieja (404)
export default defineConfig({
  optimizeDeps: { include: ['three'] },
});
