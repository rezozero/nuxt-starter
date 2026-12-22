<script setup lang="ts">
import type { ThemeProps } from '~~/types/theme'

type VCarouselControlsProps = ThemeProps & {
    // Number of snap positions, from the `controls` slot of `VCarousel`
    snapCount: number
    displayNumbers?: boolean
}

const props = defineProps<VCarouselControlsProps>()

const index = defineModel<number>({ default: 0 })

// Nothing to scroll (also before the carousel is measured): the controls are useless
const isHidden = computed(() => props.snapCount <= 1)

const progress = computed(() => props.snapCount ? (index.value + 1) / props.snapCount : 0)

function formatNumber(value: number) {
    return String(value).padStart(2, '0')
}

const numbersOutput = computed(() => {
    if (!props.displayNumbers || isHidden.value) return
    return `${formatNumber(index.value + 1)} / ${formatNumber(props.snapCount)}`
})
</script>

<template>
    <div
        :class="$style.root"
        :aria-hidden="isHidden || undefined"
    >
        <div
            v-if="numbersOutput"
            class="text-body-xs"
            :class="$style.numbers"
        >
            {{ numbersOutput }}
        </div>
        <VButton
            icon-name="arrow-left"
            :disabled="index <= 0"
            :theme="theme ?? undefined"
            :aria-label="$t('carousel.previous_slide_aria')"
            @click="index = Math.max(index - 1, 0)"
        />
        <VCarouselProgress
            :progress="progress"
            :theme="theme"
        />
        <VButton
            icon-name="arrow-right"
            :disabled="index >= snapCount - 1"
            :theme="theme ?? undefined"
            :aria-label="$t('carousel.next_slide_aria')"
            @click="index = Math.min(index + 1, snapCount - 1)"
        />
    </div>
</template>

<style lang="scss" module>
.root {
    display: var(--v-carousel-controls-display, flex);
    align-items: center;
    justify-content: var(--v-carousel-controls-justify-content, center);
    gap: px-to-rem(8);

    &[aria-hidden="true"] {
        display: var(--v-carousel-controls-hidden-display, none);
        pointer-events: none;
    }
}

.numbers {
    display: var(--v-carousel-controls-numbers-display, block);
}
</style>
