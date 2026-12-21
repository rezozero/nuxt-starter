<script lang="ts" setup>
import type { ThemeProps } from '~~/types/theme'

const props = defineProps<{
    // From 0 to 1
    progress: number
} & ThemeProps>()

const { themeClass } = useTheme({ props })
</script>

<template>
    <div
        :class="[$style.root, themeClass]"
        :style="{ '--v-carousel-progress': progress }"
        aria-hidden="true"
    >
        <div :class="$style.thumb" />
    </div>
</template>

<style lang="scss" module>
@use 'assets/scss/mixins/include-media' as *;
@use 'assets/scss/mixins/theme' as *;

.root {
    position: relative;
    overflow: hidden;
    width: px-to-rem(48);
    height: px-to-rem(2);
    flex-shrink: 0;
    background-color: var(--colors-control-content-disabled, #ccc);

    @include theme-variants('colors-control');

    @include media('>=lg') {
        width: px-to-rem(64);
    }
}

.thumb {
    width: 100%;
    height: 100%;
    background-color: var(--colors-control-content, currentColor);
    transform: scaleX(var(--v-carousel-progress, 0));
    transform-origin: left center;
    transition: transform 0.2s linear;
}
</style>
