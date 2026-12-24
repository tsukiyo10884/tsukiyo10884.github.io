/** maimai-net 各頁面的解析。全部只吃 Document，方便用存下來的 HTML 測試。 */
import type { ClearFlag, CourseRecord, SongType } from '../core/types';

const TITLE_ALIASES: Record<string, string> = {
    'Bad Apple!! feat nomico': 'Bad Apple!! feat.nomico'
};
export const normalizeTitle = (title: string): string => TITLE_ALIASES[title] ?? title;

const req = <T extends Element = Element>(root: ParentNode, selector: string): T => {
    const el = root.querySelector<T>(selector);
    if (!el) throw new Error(`找不到 ${selector}`);
    return el;
};
const all = <T extends Element = HTMLElement>(root: ParentNode, selector: string): T[] =>
    [...root.querySelectorAll<T>(selector)];
const text = (root: ParentNode, selector: string): string =>
    root.querySelector(selector)?.textContent?.trim() ?? '';
const rawText = (root: ParentNode, selector: string): string => req(root, selector).textContent ?? '';
const src = (root: ParentNode, selector: string): string | undefined =>
    root.querySelector<HTMLImageElement>(selector)?.src;
const formatScore = (value: string | undefined): string =>
    parseFloat(value?.replace('%', '') || '0').toFixed(4) + '%';

export const songType = (block: ParentNode, selector = '.music_kind_icon'): SongType =>
    src(block, selector)?.includes('music_dx.png') ? 'dx' : 'std';

const CLEAR_FLAGS: ClearFlag[] = ['sync', 'ap', 'app', 'fs', 'fsp', 'fc', 'fcp', 'fdx', 'fdxp'];
const clearFlags = (icons: HTMLImageElement[]) => Object.fromEntries(
    CLEAR_FLAGS.map(flag => [flag, icons.some(i => i.src.includes(`music_icon_${flag}`))])
) as Record<ClearFlag, boolean>;

export const parseProfile = (doc: Document) => {
    const courseRank = req<HTMLImageElement>(doc, '.h_35.f_l').src;
    const classRank = req<HTMLImageElement>(doc, '.p_l_10.h_35.f_l').src;
    return {
        icon: req<HTMLImageElement>(doc, '.w_112.f_l').src,
        name: rawText(doc, '.name_block.f_l.f_16'),
        rating: rawText(doc, '.rating_block'),
        ratingBase: req<HTMLImageElement>(doc, '.h_30.f_r').src,
        courseRank,
        courseRankText: courseRank.match(/course_rank_(\d{2})/)?.[1] ?? '',
        classRank,
        classRankText: classRank.match(/class_rank_s_(\d{2})/)?.[1] ?? '',
        star: rawText(doc, '.p_l_10.f_l.f_14'),
        userTrophyBlock: req(doc, '.trophy_block.p_3.t_c.f_0').className,
        trophy: rawText(doc, '.trophy_inner_block.f_13')
    };
};

export const parseFriendCode = (doc: Document): string =>
    text(doc, '.see_through_block.m_t_5.m_b_5.p_5.t_c.f_15');

export const parseOwnScores = (doc: Document) => all(doc, 'div.w_450.m_15.p_r.f_0').map(block => ({
    type: songType(block),
    title: normalizeTitle(block.querySelector('.music_name_block')?.textContent || '　'),
    score: formatScore(block.querySelector('.music_score_block.w_112')?.textContent?.trim()),
    flags: clearFlags(all<HTMLImageElement>(block, '.h_30.f_r'))
}));

export const parseFriendScores = (doc: Document) => all(doc, 'div.w_450.m_15.p_3.f_0').map(block => {
    const score = all(block, '.p_r.w_120.f_b')[1]?.textContent?.trim();
    const icons = block.querySelector('.t_r.f_0');
    return {
        type: songType(block),
        title: text(block, '.music_name_block'),
        score: formatScore(score === '― %' ? '' : score),
        flags: clearFlags(icons ? all<HTMLImageElement>(icons, 'img') : [])
    };
});

export const parseRatingTargets = (doc: Document) => all(doc, '.pointer.w_450.m_15.p_3.f_0').flatMap(block => {
    const difficulty = [...block.classList]
        .find(c => c.startsWith('music_') && c.endsWith('_score_back'))
        ?.replace('music_', '').replace('_score_back', '');
    if (!difficulty) return [];
    return [{
        difficulty,
        type: songType(block),
        title: normalizeTitle(block.querySelector('.music_name_block')?.textContent || '　'),
        score: formatScore(block.querySelector('.music_score_block.w_150')?.textContent?.trim())
    }];
});

const COURSE_HEADERS: [string, string][] = [
    ['2Bakl72Qo', '真段位認定'], ['1C6ZZPuoj', '段位認定'], ['3uT2WsrBT', 'Random段位認定']
];
export const parseCourseIndex = (doc: Document) => all(doc, 'div.w_480.f_0').map(block => {
    const header = src(block, 'img.w_480') ?? '';
    return {
        type: COURSE_HEADERS.find(([key]) => header.includes(key))?.[1] ?? '',
        ids: all(block, 'div.p_r.p_5').flatMap(item =>
            item.querySelector<HTMLInputElement>('input[name=idx]')?.value || [])
    };
});

export const parseCourseDetail = (doc: Document): CourseRecord => ({
    courseName: req<HTMLImageElement>(doc, 'img.course_img.h_55').src.match(/course_(\d{4})/)![1],
    remainLife: text(doc, '.course_life_txt.f_13.t_c'),
    totalScore: doc.querySelector('.course_achievement_txt.t_r')?.textContent?.replace(/\s+/g, '') || '',
    isClear: (src(doc, 'img.course_clear') || '').includes('icon_course_clear.png'),
    songs: all(doc, '.coursemusic_container.w_430.p_r.f_0').map(song => {
        const [left, total] = text(song, '.coursemusic_life_txt.f_12').split('/');
        return {
            score: text(song, '.music_score_block.w_84'),
            life: `${total}->${left}(-${Number(total) - Number(left)})`
        };
    })
});

export const parseCircle = (home: Document, ranking: Document, members: Document) => ({
    circleName: text(home, '.circle_profile_circle_name span'),
    circlePt: all(home, '.circle_totalpoint_point.f_29.f_b span')[0]?.textContent?.trim() || '',
    circleRank: all(home, '.circle_pointranking_point.f_29.f_b span')[1]?.textContent?.trim() || '',
    rankingPeriod: text(ranking, '.circle_ranking_season_bottom_txt'),
    members: all(members, '.basic_block').map(m => ({
        name: text(m, '.name_block.f_l.f_16'),
        pt: m.querySelector('.p_t_10.p_r_10.t_r')?.textContent?.replace('PT', '').trim() || ''
    })).slice(1)
});

export const parsePlaylogIds = (doc: Document): string[] =>
    all<HTMLInputElement>(doc, 'input[name="idx"]').map(el => el.value);

const playDate = (doc: Document) => all(doc, '.sub_title .v_b')[1]?.textContent?.trim();
const playRating = (doc: Document) => {
    const blocks = all(doc, '.rating_block');
    return blocks[1]?.textContent?.trim() ?? blocks[0]?.textContent?.trim();
};

export const parseHistoryEntry = (doc: Document) => ({ record_date: playDate(doc), rating: playRating(doc) });

const NOTE_TYPES = ['tap', 'hold', 'slide', 'touch', 'break'];
const parseNotes = (doc: Document) => Object.fromEntries(NOTE_TYPES.map((name, i) => {
    const [critical_perfect, perfect, great, good, miss] =
        all(doc, `tr:nth-of-type(${i + 2}) td`).map(c => c.textContent!.trim());
    return [name, { critical_perfect, perfect, great, good, miss }];
}));

export const parseRecordDetail = (doc: Document) => {
    const achievements = all<HTMLImageElement>(doc, '.h_35.m_5.f_l');
    const fastLate = all(doc, '.playlog_fl_block .p_t_5');
    const combo = all(doc, '.col2 .white');
    return {
        date: playDate(doc)!,
        track: text(doc, '.red.f_b.v_b'),
        title: req(doc, '.basic_block').childNodes[2].textContent!.trim(),
        type: songType(doc, '.playlog_music_kind_icon'),
        difficulty: req<HTMLImageElement>(doc, '.playlog_diff').src.match(/diff_(\w+)\.png/)![1],
        image: req<HTMLImageElement>(doc, '.music_img').src,
        score: text(doc, '.playlog_achievement_txt'),
        score_new_record: !!doc.querySelector('.playlog_achievement_newrecord'),
        dx_score: text(doc, '.white.p_r_5'),
        dx_score_new_record: !!doc.querySelector('.playlog_deluxscore_newrecord'),
        fast: fastLate[0].textContent!.trim(),
        late: fastLate[1].textContent!.trim(),
        star: src(doc, '.playlog_deluxscore_star'),
        achive_1: achievements[0].src,
        achive_2: achievements[1].src,
        rating: playRating(doc),
        rating_plus: text(doc, '.t_r.f_0 span'),
        notes: parseNotes(doc),
        max_combo: combo[0].textContent!.trim(),
        max_sync: combo[1].textContent!.trim(),
        levelText: text(doc, '.music_lv_back')
    };
};

export const parseClassData = (doc: Document) => {
    const img = req<HTMLImageElement>(doc, '.w_160.p_15.m_r_10').src;
    return {
        html: req(doc, '.town_block').outerHTML,
        img,
        text: img.match(/class_rank_l_(\d{2})/)![1],
        point: text(doc, '.class_point_txt .f_29.f_b')
    };
};

export const parseCollection = (pages: Record<'collection' | 'nameplate' | 'frame' | 'character' | 'home' | 'option' | 'circle', Document>) => {
    const { collection, nameplate, frame, character, home, option, circle } = pages;
    return {
        icon: src(collection, '.w_80.m_r_10.f_l'),
        nameplate: src(nameplate, '.w_396.m_r_10'),
        frame: src(frame, '.w_396.m_r_10'),
        trophy: rawText(home, '.trophy_inner_block.f_13'),
        trophyBlock: req(home, '.trophy_block.p_3.t_c.f_0').className,
        characters: all<HTMLImageElement>(character, '.collection_setting_block .chara_cycle_img').map(i => i.src),
        charactersLevel: all(character, '.see_through_block.collection_setting_block .collection_chara_img_block').map(block => ({
            lv: block.querySelector('.collection_chara_lv_block.f_13')?.textContent?.replace('Lv', '').trim() ?? '',
            reborn: text(block, '.collection_chara_awakening_block_reborn_txt.f_11')
        })),
        name: rawText(home, '.name_block.f_l.f_16'),
        rating: home.querySelector('.rating_block')?.textContent ?? undefined,
        ratingBase: src(home, '.h_30.f_r'),
        courseRank: src(home, '.h_35.f_l'),
        classRank: src(home, '.p_l_10.h_35.f_l'),
        dispRate: option.querySelector<HTMLSelectElement>('select[name=dispRate]')?.value ?? null,
        circleName: text(circle, '.circle_profile_circle_name span'),
        circleImg: src(circle, '.circle_profile_class img')
    };
};

export const parseGateStatus = (gateDoc: Document, mapDoc: Document, map: string | null) => ({
    headerImg: src(gateDoc, '.w_450'),
    gateImgHTML: gateDoc.querySelectorAll('.ks_block')[0]?.innerHTML,
    mapHTML: map === null ? undefined : all(mapDoc, '.m_10.m_t_0.f_0').find(b => b.textContent!.includes(map))?.outerHTML
});

export const parseGateKey = (doc: Document) => ({
    gateImg: all<HTMLImageElement>(doc, '.ks_block img')[1]?.src,
    gateAcvImgHTML: doc.querySelector('.ks_acv_img')?.outerHTML
});

/** 單曲頁面上各難度最後遊玩日期中最新的一個 */
export const parseLastPlayed = (doc: Document): string =>
    ['remaster', 'master', 'expert', 'advanced', 'basic']
        .map(diff => doc.querySelector(`#${diff} td:nth-of-type(2)`)?.textContent?.trim())
        .filter(date => date && date !== '―')
        .map(date => new Date(date!))
        .sort((a, b) => b.getTime() - a.getTime())[0]
        ?.toLocaleDateString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit' }) || '0000-00-00';
