<script lang="ts">
    let { title, outer = 'col-12 d-flex align-items-center my-3', line = 'section-divider' }:
        { title: string; outer?: string; line?: string } = $props();
</script>

<div class={outer}>
    <div class="{line} left"></div>
    <b class="px-3 section-divider-title">{title}</b>
    <div class="{line} right"></div>
</div>
