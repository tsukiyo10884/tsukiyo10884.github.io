import { defineConfig } from 'vite';

// 抓取器要能被書籤直接用 <script> 載入，所以打包成單一 IIFE，網址維持 mai-tools/fetch_data.js
export default defineConfig({
    publicDir: false,
    build: {
        outDir: '../mai-tools',
        emptyOutDir: false,
        lib: {
            entry: 'src/fetcher/main.ts',
            formats: ['iife'],
            name: 'maiToolsFetcher',
            fileName: () => 'fetch_data.js'
        }
    }
});
