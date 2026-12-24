export const getJson = async <T>(path: string): Promise<T> => {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`HTTP ${res.status}：${path}`);
    return res.json();
};

/** 卡片的隨機傾斜角度 */
export const tilt = () => Math.floor(Math.random() * 5);

export const difficultyClass = (difficulty: string) => difficulty.replace(' ', '-').toLowerCase();

/** 點歌卡跳到 arcade-songs */
export const openSongDetail = (song: { title: string; type: string }) =>
    window.open(`https://arcade-songs.zetaraku.dev/maimai/?title=${encodeURIComponent(song.title)}&types=${song.type}`, '_blank');

export const proxied = (url: string) => 'https://wsrv.nl/?url=' + encodeURIComponent(url);

export const formatDate = (date: Date, withTime = false): string => {
    const pad = (n: number) => String(n).padStart(2, '0');
    const day = `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())}`;
    return withTime ? `${day} ${pad(date.getHours())}:${pad(date.getMinutes())}` : day;
};
