import { ratingList, withRating } from '../../core/ratingList';
import { gainCharts } from '../../core/suggestion';
import type { RemovedSongEntry, Region, UserData, VersionInfo } from '../../core/types';
import { makeContext } from '../../core/versions';
import { getJson } from '../shared/util';
import { getHistory } from './history';

export type View = 'none' | 'overview' | 'rating' | 'suggestion' | 'plate' | 'level' | 'course' | 'axuan';

class Store {
    versions = $state.raw<VersionInfo[]>([]);
    removed = $state<Partial<Record<Region, RemovedSongEntry[]>>>({});
    data = $state.raw<UserData | null>(null);
    /** Firestore 上的紀錄：undefined=讀取中，null=讀取失敗 */
    history = $state.raw<UserData['ratingRecord']>(undefined);
    region = $state<Region>('intl');
    view = $state<View>('none');
    /** 切換功能時遞增，讓畫面回到初始狀態 */
    visit = $state(0);
    status = $state('');
    problems = $state<string[]>([]);
    isFriend = $state(false);
    importHidden = $state(false);

    // 勾選框的狀態在各功能之間保留
    completion = $state<'all' | 'done' | 'todo'>('all');
    played = $state<'all' | 'done' | 'todo'>('all');

    special = $state<'ayo' | 'axuan' | null>(null);
    profileVisible = $state(false);
    statCleared = $state(false);
    greeting = $state('');

    context = $derived(makeContext(this.versions, this.region, new Date().toISOString().split('T')[0]));
    ratingList = $derived(this.data ? ratingList(this.data.songs, this.context) : { rating_new: [], rating_others: [] });
    top = $derived([...this.ratingList.rating_new, ...this.ratingList.rating_others]);
    charts = $derived(this.data ? gainCharts(this.data.songs, this.top, this.context) : []);
    ratedSongs = $derived(this.data?.songs.map(withRating) ?? []);

    show(view: View) {
        this.view = view;
        this.visit++;
        this.statCleared = false;
        this.greeting = '';
    }

    matches(filter: 'all' | 'done' | 'todo', done: boolean) {
        return filter === 'all' || (filter === 'done') === done;
    }

    async init() {
        this.versions = await getJson<VersionInfo[]>('json/version.json');
    }

    async loadRemoved() {
        const region = this.region;
        this.removed[region] ??= await getJson<RemovedSongEntry[]>(`json/removed_song_${region}.json`);
    }

    async load(data: UserData) {
        this.data = data;
        this.status = '';
        this.history = undefined;
        try {
            const history = await getHistory(data.userInfo.id);
            if (this.data === data) this.history = history;
        } catch (e) {
            console.error(e);
            this.history = null;
        }
    }

    exportData(): UserData {
        const { rating_new, rating_others } = this.ratingList;
        return { ...this.data!, ratingRecord: this.history, ratingSongList: { rating_new, rating_others } };
    }
}

export const store = new Store();
