import { svelte, vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const pages = resolve(import.meta.dirname, 'pages');

// 建置結果直接放進 mai-tools/(GitHub Pages 直接發布，不需要改 repo 設定)
export default defineConfig({
    root: pages,
    base: './',
    publicDir: false,
    plugins: [svelte({ preprocess: vitePreprocess() })],
    build: {
        outDir: '../../mai-tools',
        emptyOutDir: false,
        chunkSizeWarningLimit: 700,
        rollupOptions: {
            input: readdirSync(pages).filter(f => f.endsWith('.html')).map(f => resolve(pages, f))
        }
    }
});
