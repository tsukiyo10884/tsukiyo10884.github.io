/**
 * 假的 maimai-net：依照解析器會用到的結構組出最小網頁。
 * 內容全部是虛構的；結構來自原本抓取器使用的 selector。
 */
import { readFileSync } from 'node:fs';

const repoJson = (name) => JSON.parse(readFileSync(new URL(`../../mai-tools/json/${name}`, import.meta.url), 'utf8'));
const IMG = 'https://maimaidx-eng.com/maimai-mobile/img';
const img = (file, cls = '') => `<img class="${cls}" src="${IMG}/${file}">`;
const DIFFS = ['basic', 'advanced', 'expert', 'master', 'remaster'];

const profile = `
  ${img('Icon/abc.png', 'w_112 f_l')}
  <div class="trophy_block trophy_Gold p_3 t_c f_0"><div class="trophy_inner_block f_13"><span>測試稱號</span></div></div>
  <div class="name_block f_l f_16">ＴＥＳＴ</div>
  <div class="rating_block">15000</div>
  ${img('rating_base_rainbow.png', 'h_30 f_r')}
  ${img('course/course_rank_10abcd.png', 'h_35 f_l')}
  ${img('class/class_rank_s_14abcd.png', 'p_l_10 h_35 f_l')}
  <div class="p_l_10 f_l f_14">×12</div>`;

const songs = [['Song A', true], ['Bad Apple!! feat nomico', false], ['曲"C\'', true]];
const kind = (dx) => img(dx ? 'music_dx.png' : 'music_standard.png', 'music_kind_icon');
const icons = ['music_icon_fcp.png', 'music_icon_fdxp.png', 'music_icon_sssp.png'];

const ownList = (diff) => songs.map(([title, dx], i) => `
  <div class="w_450 m_15 p_r f_0">${kind(dx)}<div class="music_name_block">${title}</div>
  ${diff + i < 6 ? `<div class="music_score_block w_112"> ${99 + i * 0.5}% </div>` : ''}
  ${i === 0 ? icons.map(f => img(f, 'h_30 f_r')).join('') : img('music_icon_back.png', 'h_30 f_r')}</div>`).join('');

const friendList = () => songs.map(([title, dx], i) => `
  <div class="w_450 m_15 p_3 f_0">${kind(dx)}<div class="music_name_block"> ${title} </div>
  <div class="p_r w_120 f_b">my</div><div class="p_r w_120 f_b"> ${i === 1 ? '― %' : '100.1%'} </div>
  <div class="t_r f_0">${i === 0 ? icons.map(f => img(f)).join('') : ''}</div></div>`).join('');

const ratingTargets = `
  <div class="pointer w_450 m_15 p_3 f_0 music_master_score_back">${kind(true)}<div class="music_name_block">Song A</div><div class="music_score_block w_150">99%</div></div>
  <div class="pointer w_450 m_15 p_3 f_0 music_expert_score_back">${kind(true)}<div class="music_name_block">Gone Song</div><div class="music_score_block w_150">100.6%</div></div>`;

const courseIndex = `
  <div class="w_480 f_0">${img('course/2Bakl72Qo.png', 'w_480')}<div class="p_r p_5"><input name="idx" value="c1"></div><div class="p_r p_5"></div></div>
  <div class="w_480 f_0">${img('course/1C6ZZPuoj.png', 'w_480')}<div class="p_r p_5"><input name="idx" value="c2"></div></div>`;
const courseDetail = (idx) => `
  ${img(idx === 'c1' ? 'icon_course_clear.png' : 'icon_course_failed.png', 'course_clear')}
  ${img(`course/course_${idx === 'c1' ? '1101' : '1005'}.png`, 'course_img h_55')}
  <div class="course_life_txt f_13 t_c"> 120 </div><div class="course_achievement_txt t_r"> 395.1234 % </div>
  ${[1, 2].map(n => `<div class="coursemusic_container w_430 p_r f_0"><div class="music_score_block w_84">9${n}.0%</div><div class="coursemusic_life_txt f_12">${100 - n * 7}/100</div></div>`).join('')}`;

const circleHome = `
  <div class="circle_profile_circle_name"><span>圈圈</span></div><div class="circle_profile_class">${img('circle/class.png')}</div>
  <div class="circle_totalpoint_point f_29 f_b"><span>1234</span></div>
  <div class="circle_pointranking_point f_29 f_b"><span>x</span><span>56</span></div>`;
const circleMembers = ['header', 'ＴＥＳＴ', 'B'].map((n, i) => `
  <div class="basic_block"><div class="name_block f_l f_16">${n}</div><div class="p_t_10 p_r_10 t_r">${i * 100}PT</div></div>`).join('');

const playlog = ['p1', 'p2', 'p3'];
const playDetail = (idx) => {
  const n = playlog.indexOf(idx) + 1;
  return `
  <div class="sub_title"><span class="v_b">TRACK</span><span class="v_b">2026/12/0${n} 10:00</span></div>
  <span class="red f_b v_b">TRACK 0${n}</span>
  <div class="basic_block"> <div class="music_lv_back">13+</div>Song A</div>
  ${img('diff_master.png', 'playlog_diff')}${img('music_dx.png', 'playlog_music_kind_icon')}${img('cover.png', 'music_img')}
  <div class="playlog_achievement_txt">100.${n}000%</div>${n === 1 ? '<div class="playlog_achievement_newrecord"></div>' : ''}
  <div class="white p_r_5">1,000 / 1,200</div>${n === 2 ? '<div class="playlog_deluxscore_newrecord"></div>' : ''}
  <div class="playlog_fl_block"><div class="p_t_5">3</div><div class="p_t_5">4</div></div>
  ${n === 1 ? img('star.png', 'playlog_deluxscore_star') : ''}
  ${img('a1.png', 'h_35 m_5 f_l')}${img('a2.png', 'h_35 m_5 f_l')}
  <div class="rating_block">${14999 + (n === 3 ? 2 : 1)}</div><div class="t_r f_0"><span>(+1)</span></div>
  <table><tbody><tr><th></th></tr>${[1, 2, 3, 4, 5].map(r => `<tr><td>${r}</td><td>1</td><td>2</td><td>3</td><td>4</td></tr>`).join('')}</tbody></table>
  <div class="col2"><span class="white">500/600</span></div><div class="col2"><span class="white">―</span></div>`;
};

const gateDetail = (no) => `
  ${img(`gate${no}_header.png`, 'w_450')}
  <div class="ks_block"><p>gate ${no}</p>${img('a.png')}${img(`key${no}.png`)}</div>
  <div class="ks_acv_img">acv ${no}</div>`;
const MAPS = ['スカイストリートちほー6', '天界ちほー8', 'BLACK ROSEちほー10', 'メトロポリスちほー9', 'なないろちほー', 'ドラゴンちほー4', '7sRefちほー4'];
const mapPage = MAPS.map(m => `<div class="m_10 m_t_0 f_0">${m}</div>`).join('');
const musicDetail = `<table id="master"><tbody><tr><td>x</td><td>2025/03/04 12:00</td></tr></tbody></table>
  <table id="expert"><tbody><tr><td>x</td><td>―</td></tr></tbody></table>
  <table id="basic"><tbody><tr><td>x</td><td>2025/05/20 09:00</td></tr></tbody></table>`;

const playerData = `<div class="town_block"><b>class</b></div>${img('class/class_rank_l_14abcd.png', 'w_160 p_15 m_r_10')}
  <div class="class_point_txt"><span class="f_29 f_b"> 12 </span></div>`;

const collectionPage = {
  'collection/': img('icon.png', 'w_80 m_r_10 f_l'),
  'collection/nameplate': img('nameplate.png', 'w_396 m_r_10'),
  'collection/frame': img('frame.png', 'w_396 m_r_10'),
  'collection/character': `<div class="see_through_block collection_setting_block">${[1, 2, 3, 4, 5].map(n => `
    <div class="collection_chara_img_block">${img(`chara${n}.png`, 'chara_cycle_img')}<div class="collection_chara_lv_block f_13">Lv${n * 40}</div>
    ${n === 2 ? '<div class="collection_chara_awakening_block_reborn_txt f_11">1</div>' : ''}</div>`).join('')}</div>`,
  'home/userOption/updateUserOption/': '<select name="dispRate"><option value="0">a</option><option value="2" selected>b</option></select>'
};

const sheetData = {
  songs: ['Song A', 'Bad Apple!! feat.nomico', '曲"C\''].map((songId, i) => ({
    songId, imageName: `img${i}.png`,
    sheets: ['std', 'dx'].flatMap(type => DIFFS.map((difficulty, d) => ({
      type, difficulty, version: 'CiRCLE', ...(d === 4 ? { internalLevelValue: 13 } : { internalLevel: `${8 + d}.${i}` })
    })))
  }))
};

export const page = (path) => {
  const u = new URL(path, 'https://maimaidx-eng.com/maimai-mobile/');
  const p = u.pathname.replace('/maimai-mobile/', '');
  const q = u.searchParams;
  if (collectionPage[p]) return collectionPage[p];
  switch (p) {
    case 'home': case 'home/': case 'friend/friendDetail/': return profile;
    case 'friend/userFriendCode/': return '<div class="see_through_block m_t_5 m_b_5 p_5 t_c f_15"> 1234567890123 </div>';
    case 'record/musicGenre/search/': return ownList(Number(q.get('diff')));
    case 'friend/friendGenreVs/battleStart/': return friendList();
    case 'home/ratingTargetMusic/': return ratingTargets;
    case 'record/course/': return courseIndex;
    case 'record/courseDetail/': return courseDetail(q.get('idx'));
    case 'circle/': return circleHome;
    case 'circle/circleRanking/': return '<div class="circle_ranking_season_bottom_txt">2026/12</div>';
    case 'circle/circleMember/': return circleMembers;
    case 'record/': return playlog.map(i => `<input name="idx" value="${i}">`).join('');
    case 'record/playlogDetail/': return playDetail(q.get('idx'));
    case 'map/kaleidxScopeDetail/': return gateDetail(q.get('gate'));
    case 'map/': return mapPage;
    case 'record/musicDetail/': return musicDetail;
    case 'playerData/': return playerData;
    default: throw new Error('mock 沒有這一頁: ' + path);
  }
};

export const jsonFor = (url) => {
  if (url.endsWith('/maimai/data.json')) return sheetData;
  return repoJson(url.split('/mai-tools/json/')[1]);
};

/** 要比對的情境 */
export const SCENARIOS = {
  home: 'https://maimaidx-eng.com/maimai-mobile/home/',
  homeJp: 'https://maimaidx.jp/maimai-mobile/home/',
  friend: 'https://maimaidx-eng.com/maimai-mobile/friend/friendDetail/?idx=999',
  record: 'https://maimaidx-eng.com/maimai-mobile/record/',
  playerData: 'https://maimaidx-eng.com/maimai-mobile/playerData/',
  collection: 'https://maimaidx-eng.com/maimai-mobile/collection/',
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 9, 10].map(n =>
    ['gate' + n, `https://maimaidx-eng.com/maimai-mobile/map/kaleidxScopeDetail/?gate=${n}`]))
};
