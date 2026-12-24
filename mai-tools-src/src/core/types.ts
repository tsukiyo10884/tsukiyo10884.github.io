export type Region = 'intl' | 'jp';
export type SongType = 'std' | 'dx';
export type Difficulty = 'basic' | 'advanced' | 'expert' | 'master' | 'remaster';

export type ClearFlag = 'sync' | 'ap' | 'app' | 'fs' | 'fsp' | 'fc' | 'fcp' | 'fdx' | 'fdxp';

export interface Song extends Partial<Record<ClearFlag, boolean>> {
    title: string;
    type: SongType;
    difficulty: Difficulty;
    /** 百分比字串，例如 "100.5000%" */
    score: string;
    internalLevel: number | null;
    image: string;
    versionInternational?: string;
    versionJapan?: string;
}

export type RatedSong = Song & { rating: number };

export interface UserInfo {
    id: string;
    name: string;
    icon: string;
    rating: string;
    ratingBase: string;
    courseRank: string;
    courseRankText: string;
    classRank: string;
    classRankText: string;
    star: string;
    userTrophyBlock: string;
    trophy: string;
}

export interface CourseRecord {
    courseName: string;
    remainLife: string;
    totalScore: string;
    isClear: boolean;
    songs: { score: string; life: string }[];
}

export interface Circle {
    circleName?: string;
    circlePt?: string;
    circleRank?: string;
    rankingPeriod?: string;
    members?: { name: string; pt: string }[];
}

export interface RatingEntry {
    rating: string | number;
    record_date: string | Date;
}

export interface UserData {
    userInfo: UserInfo;
    songs: Song[];
    /** 好友資料沒有以下欄位 */
    course?: { type: string; courseRecord: CourseRecord[] }[] | null;
    circle?: Circle;
    ratingHistory?: RatingEntry[];
    ratingRecord?: RatingEntry[] | null;
    ratingSongList?: { rating_new: RatedSong[]; rating_others: RatedSong[] };
}

export interface VersionInfo {
    versionName: string;
    plateName: string;
    startDateJP: string | null;
    startDateIntl: string | null;
}

export interface RemovedSongEntry {
    removeDate: string;
    removeSongs: { title: string }[];
}
