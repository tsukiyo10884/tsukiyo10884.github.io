<script lang="ts">
    import { classText, PROFILE_COURSE_TEXT } from '../../core/profile';
    import type { UserInfo } from '../../core/types';
    import { proxied } from '../shared/util';

    let { user, hidden = false }: { user: UserInfo; hidden?: boolean } = $props();
    const NET = 'https://maimaidx-eng.com/maimai-mobile/img/';
</script>

<div class="basic_block p_10 f_0" style:display={hidden ? 'none' : undefined}>
    <img id="user-icon" loading="lazy" class="w_112 f_l" src={proxied(user.icon)} alt="">
    <div class="p_l_10 f_l">
        <div id="user-trophy-block" class="{user.userTrophyBlock} trophy_block p_3 t_c f_0">
            <div class="trophy_inner_block f_13">
                <span id="user-trophy">{user.trophy}</span>
            </div>
        </div>
        <div class="m_b_5">
            <div id="user-name" class="name_block f_l f_16">{user.name}</div>
            <div class="f_r t_r f_0">
                <div class="p_r p_3">
                    <img id="user-rating-base" class="h_30 f_r" src={proxied(user.ratingBase)} alt="">
                    <div id="user-rating" class="rating_block">{user.rating}</div>
                </div>
            </div>
            <div class="clearfix"></div>
        </div>
        <img src={proxied(NET + 'line_01.png')} class="user_data_block_line" alt="">
        <div class="clearfix"></div>
        <div class="row mb-1">
            <div id="div-user-course-rank-text" class="col-3">
                <h6>rank</h6>
                <span>{PROFILE_COURSE_TEXT[user.courseRankText]}</span>
            </div>
            <div id="div-user-class-rank-text" class="col-3">
                <h6>class</h6>
                <span>{classText(user.classRankText)}</span>
            </div>
            <div id="div-user-star-text" class="col-3">
                <h6>star</h6>
                <span>☆{user.star}</span>
            </div>
        </div>
        <img id="user-course-rank" class="h_35 f_l" src={proxied(user.courseRank)} alt="">
        <img id="user-class-rank" class="p_l_10 h_35 f_l" src={proxied(user.classRank)} alt="">
        <div class="p_l_10 f_l f_14">
            <img class="h_30 m_3 v_m" src={proxied(NET + 'icon_star.png')} alt=""><span id="user-star">{user.star}</span>
        </div>
    </div>
    <div class="clearfix"></div>
</div>
