/** 歷史 R 值(Firestore)。只有查詢和新增，沒有刪除。 */
import type { RatingEntry } from '../../core/types';

const config = {
    apiKey: 'AIzaSyDCLc_eSevQS1UvxSrP7smqMDMX7vpRqwY',
    authDomain: 'mai-tools-1f4ac.firebaseapp.com',
    projectId: 'mai-tools-1f4ac',
    storageBucket: 'mai-tools-1f4ac.firebasestorage.app',
    messagingSenderId: '798518415925',
    appId: '1:798518415925:web:19073fbcc79a2e0e89d77c',
    measurementId: 'G-P2S8Z05HCF'
};

/** 本機開發時不碰正式資料庫 */
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);

const open = async () => {
    const [{ initializeApp, getApps }, store] = await Promise.all([import('firebase/app'), import('firebase/firestore')]);
    const app = getApps()[0] ?? initializeApp(config);
    return { store, ratings: store.collection(store.getFirestore(app), 'ratings') };
};

export const getHistory = async (userId: string): Promise<RatingEntry[]> => {
    if (isLocal) return [];
    const { store, ratings } = await open();
    const snapshot = await store.getDocs(store.query(ratings,
        store.where('id', '==', userId), store.orderBy('record_date', 'asc')));
    return snapshot.docs.map(doc => ({
        id: doc.data().id,
        rating: doc.data().rating,
        record_date: doc.data().record_date.toDate()
    })).slice(-50);
};

const day = (value: string | Date) => new Date(value).toDateString();

/** 要上傳的紀錄：略過已存在的 rating，同一天只留最高的 */
export const pendingUploads = (local: RatingEntry[], existing: RatingEntry[]): RatingEntry[] => {
    const perDay = new Map<string, RatingEntry>();
    for (const entry of local) {
        if (existing.some(e => e.rating === entry.rating)) continue;
        const kept = perDay.get(day(entry.record_date));
        if (!kept || Number(kept.rating) < Number(entry.rating)) {
            perDay.set(day(entry.record_date), { rating: entry.rating, record_date: kept?.record_date ?? entry.record_date });
        }
    }
    return [...perDay.values()];
};

export const uploadHistory = async (userId: string, local: RatingEntry[]): Promise<void> => {
    if (isLocal) return;
    const pending = pendingUploads(local, await getHistory(userId));
    const { store, ratings } = await open();
    for (const entry of pending) {
        await store.addDoc(ratings, {
            id: userId,
            rating: entry.rating,
            record_date: store.Timestamp.fromDate(new Date(entry.record_date))
        });
    }
};
