<script lang="ts">
    import { RECORD_COURSE_TEXT } from '../../../core/profile';
    import type { Difficulty, SongType } from '../../../core/types';
    import SongCard from '../../shared/SongCard.svelte';
    import { getJson } from '../../shared/util';
    import { store } from '../store.svelte';
    import { course } from './courseState.svelte';

    let { part }: { part: 'stat' | 'table' } = $props();

    interface CourseFile {
        type: string;
        course: {
            courseName: string;
            totalLives: number;
            lifeLossPerJudgement: { great: number; good: number; miss: number };
            lifeRecoveryPerSong: number;
            songs: { title: string; type: SongType; difficulty: Difficulty }[];
        }[];
    }

    const best = $derived.by(() => {
        const cleared = (store.data!.course ?? []).flatMap(c => c.courseRecord)
            .filter(r => r.isClear).map(r => parseInt(r.courseName, 10)).filter(n => !isNaN(n));
        return cleared.length ? RECORD_COURSE_TEXT[String(Math.max(...cleared)).padStart(4, '0')] : undefined;
    });

    const path = $derived.by(() => {
        const version = store.context.currentVersion.toLowerCase()
            .replace(/ /g, '_').replace(/~/g, '').replace(/__+/g, '_');
        return `json/course/course_${version}_${store.region}.json`;
    });

    const songData = (song: { title: string; type: SongType; difficulty: Difficulty }) =>
        store.data!.songs.find(s => s.title === song.title && s.type === song.type && s.difficulty === song.difficulty) ?? {
            ...song,
            internalLevel: '?',
            score: '---',
            image: 'https://maimaidx-eng.com/maimai-mobile/img/music_icon_back.png'
        };

    const record = (type: string, name: string) =>
        store.data!.course?.find(c => c.type === type)?.courseRecord
            .find(r => RECORD_COURSE_TEXT[r.courseName] === name);
</script>

{#snippet failure(message: string)}
    <div class="col-12 py-5 text-center">無資料<br><small class="text-muted">{path}</small><br><small class="text-muted">{message}</small></div>
{/snippet}

{#if part === 'stat'}
    <div id="course-info" class="d-flex align-items-center">
        <div>
            <p>目前最高合格段位: {best ?? '尚無挑戰紀錄'}</p>
            <p class="f_12">※十段合格後才能挑戰真段位認定<br />　真皆伝合格後才能挑戰裏皆伝<br />　(雙人遊玩時，一方可挑戰另一方就也可跳級挑戰)</p>
        </div>
    </div>
{:else}
    {#await getJson<CourseFile[]>(path) then file}
        {#if course.type === null}
            <div class="row">
                {#each file as group}
                    <div class="col-3"><button class="w-100 course-button" onclick={() => course.type = group.type}>{group.type}</button></div>
                {/each}
            </div>
        {:else}
            {#each file.find(g => g.type === course.type)?.course ?? [] as item}
                {@const played = record(course.type, item.courseName)}
                <div class="course-block p_0" class:mb-5={!played}>
                    <div class="course-info text-center mb-3">
                        <div class="col-12 d-flex align-items-center">
                            <div class="section-divider left"></div>
                            <div class="section-divider-title f-20 m-0">
                                <div class="pt-4 m-0">
                                    <p class="mb-0"><b>{item.courseName}</b></p>
                                    {!played ? '(尚未挑戰)' : played.isClear ? '合格' : '不合格'}
                                </div>
                            </div>
                            <div class="section-divider right"></div>
                        </div>
                        <p class="mb-4">Life {item.totalLives} | great -{item.lifeLossPerJudgement.great} / good -{item.lifeLossPerJudgement.good} / miss -{item.lifeLossPerJudgement.miss} | pass + {item.lifeRecoveryPerSong}</p>
                    </div>
                    <div class="course-song-card row justify-content-center gap-3">
                        {#each item.songs as song, index}
                            <div style="width:fit-content">
                                <SongCard song={songData(song)} />
                                {#if played?.songs[index]}
                                    <p class="mt-2 mb-0">成績：{played.songs[index].score}</p>
                                    <p class="mb-0">命數：{played.songs[index].life}</p>
                                {/if}
                            </div>
                        {/each}
                    </div>
                    <div class="course-info text-center mt-3">
                        {#if played}<p class="mb-2">總成績：{played.totalScore}、剩餘命數：{played.remainLife}</p>{/if}
                    </div>
                </div>
            {:else}
                {@render failure('這個版本沒有這類段位')}
            {/each}
        {/if}
    {:catch error}
        {@render failure(error.message)}
    {/await}
{/if}
