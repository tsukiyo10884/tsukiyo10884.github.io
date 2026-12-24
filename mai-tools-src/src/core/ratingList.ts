import { ratingOf } from './rating';
import type { RatedSong, Song } from './types';
import { isNewSong, type Context } from './versions';

export const withRating = (song: Song): RatedSong =>
    ({ ...song, rating: ratingOf(song.internalLevel, song.score) });

const byRating = (a: RatedSong, b: RatedSong) =>
    b.rating - a.rating || parseFloat(b.score) - parseFloat(a.score);

/** R值入選曲：新曲 15 首 + 舊曲 35 首 */
export const ratingList = (songs: Song[], ctx: Context) => {
    const top = (isNew: boolean, count: number) =>
        songs.filter(s => isNewSong(s, ctx) === isNew).map(withRating).sort(byRating).slice(0, count);
    return { rating_new: top(true, 15), rating_others: top(false, 35) };
};

export const averageRating = (songs: RatedSong[]): string | number => {
    const played = songs.filter(s => s.score !== '0.0000%');
    return played.length ? (played.reduce((sum, s) => sum + s.rating, 0) / played.length).toFixed(2) : 0;
};
