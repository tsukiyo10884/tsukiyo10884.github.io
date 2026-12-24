/**
 * 抓取器(跑在 maimai-net)與結果頁(跑在本站)之間的訊息。
 * 格式沿用舊版，只多了 ready / error / warning，讓快取到舊檔案的人也能運作。
 */
export type Message =
    | { type: 'ready' }
    | { type: 'jp'; payload: boolean }
    | { type: 'init'; payload: string | null }
    | { type: 'special'; payload: 'ayo' | 'axun' }
    | { type: 'difficulty'; payload: string }
    | { type: 'course' | 'circle'; payload: null }
    | { type: 'result' | 'result-friend' | 'ratingHistory' | 'record' | 'playerData' | 'collection'; payload: any }
    | { type: `gate${number}`; payload: any }
    | { type: 'error'; payload: string }
    | { type: 'warning'; payload: string[] };

export const MAIMAI_ORIGINS = ['https://maimaidx-eng.com', 'https://maimaidx.jp'];

export const isTrusted = (event: MessageEvent, selfOrigin: string): boolean =>
    (event.origin === selfOrigin || MAIMAI_ORIGINS.includes(event.origin)) &&
    !!event.data && typeof event.data.type === 'string';

/** 結果頁：收訊息，並告訴開啟者自己準備好了 */
export const listen = (handler: (message: Message) => void): void => {
    window.addEventListener('message', event => {
        if (isTrusted(event, location.origin)) handler(event.data);
    });
    // 只是一個不含資料的通知，開啟者的網域事先不知道所以用 *
    window.opener?.postMessage({ type: 'ready' }, '*');
};
