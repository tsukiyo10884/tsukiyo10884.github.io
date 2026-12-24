<script lang="ts">
    let { flies = $bindable() }: { flies: number[] } = $props();

    // 每隻蒼蠅不斷飛向隨機位置
    const wander = (el: HTMLElement) => {
        let timer: ReturnType<typeof setTimeout>;
        const move = () => {
            if (el.dataset.swatted) return;
            const duration = 500 + Math.random() * 800;
            el.style.transition = `left ${duration}ms ease-in-out, top ${duration}ms ease-in-out`;
            el.style.left = `${Math.random() * (window.innerWidth - 100)}px`;
            el.style.top = `${Math.random() * (window.innerHeight - 100)}px`;
            timer = setTimeout(move, duration);
        };
        timer = setTimeout(move, 20);
        return { destroy: () => clearTimeout(timer) };
    };
    // 停在原地淡出後移除
    const swat = (id: number, el: HTMLElement) => {
        if (el.dataset.swatted) return;
        el.dataset.swatted = '1';
        const { left, top } = getComputedStyle(el);
        Object.assign(el.style, { left, top, transition: 'opacity 300ms', opacity: '0' });
        setTimeout(() => flies = flies.filter(f => f !== id), 300);
    };
</script>

{#each flies as id (id)}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
    <img class="fly" src="./img/special/ayo_mini.webp" alt="fly" use:wander
        onclick={(e) => swat(id, e.currentTarget)} ontouchstart={(e) => swat(id, e.currentTarget)}>
{/each}
