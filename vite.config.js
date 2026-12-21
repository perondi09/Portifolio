import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/Portifolio/' : '/',
  build: {
    outDir: 'dist',
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    // Procedural scene tests render many full frames; give slow CI runners headroom.
    testTimeout: 30000,
  },
}));
