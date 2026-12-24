import { defineConfig } from 'vitest/config';

// 不沿用 vite.config.ts(它的 root 是 pages/)
export default defineConfig({
    test: { include: ['test/**/*.test.ts'] }
});
