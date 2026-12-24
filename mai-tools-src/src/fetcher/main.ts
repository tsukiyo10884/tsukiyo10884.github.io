/** 書籤載入的進入點，打包成 mai-tools/fetch_data.js */
import type { Message } from '../protocol';
import { run, type Env } from './tasks';

// currentScript 只有在同步執行時拿得到
const script = new URL((document.currentScript as HTMLScriptElement).src);
const siteBase = `${script.origin}/mai-tools/`;

/** 開啟結果頁，等它回報 ready 之後才開始傳；舊版頁面不會回報，所以逾時後照樣傳 */
const open = (page: string) => new Promise<(message: Message) => void>((resolve, reject) => {
    const child = window.open(siteBase + page);
    if (!child) {
        reject(new Error('無法開啟結果頁，請允許彈出式視窗'));
        return;
    }
    const done = () => {
        clearTimeout(timer);
        window.removeEventListener('message', onMessage);
        resolve(message => child.postMessage(message, script.origin));
    };
    const onMessage = (event: MessageEvent) => {
        if (event.source === child && event.origin === script.origin && event.data?.type === 'ready') done();
    };
    window.addEventListener('message', onMessage);
    const timer = setTimeout(done, 5000);
});

const env: Env = {
    url: new URL(location.href),
    document,
    siteBase,
    css: script.searchParams.get('css'),
    open,
    delay: ms => new Promise(r => setTimeout(r, ms)),
    fetchDoc: async url => {
        const res = await fetch(url, { credentials: 'include' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return new DOMParser().parseFromString(await res.text(), 'text/html');
    },
    fetchJson: async url => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`HTTP ${res.status}：${url}`);
        return res.json();
    }
};

run(env).then(handled => {
    if (!handled) alert('這個頁面沒有可用的功能');
});
