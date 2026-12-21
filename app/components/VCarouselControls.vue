<script setup lang="ts">
import type { ThemeProps } from '~~/types/theme'

type VCarouselControlsProps = ThemeProps & {
    progress?: number
    disabledPrev?: boolean
    disabledNext?: boolean
    totalIndexes?: number
    currentIndex?: number
    displayNumbers?: boolean
}

const props = withDefaults(defineProps<VCarouselControlsProps>(), {
    disabledPrev: true,
    disabledNext: false,
    progress: 0,
})

const emit = defineEmits<{
    prev: []
    next: []
}>()

// Nothing to scroll: the controls are useless
const isHidden = computed(() => props.disabledPrev && props.disabledNext)

/**
 * The progress is the current index over the total indexes (the positions reachable by scrolling),
 * falling back to a plain 0-1 progress value when those aren't provided.
 */
const internalProgress = computed(() => {
    if (!props.totalIndexes || props.currentIndex == null) return props.progress
    return (props.currentIndex + 1) / props.totalIndexes
})

function formatNumber(value: number) {
    return String(value).padStart(2, '0')
}

const numbersOutput = computed(() => {
    if (!props.displayNumbers || !props.totalIndexes || props.currentIndex == null) return
    return `${formatNumber(props.currentIndex + 1)} / ${formatNumber(props.totalIndexes)}`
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
            :disabled="disabledPrev"
            :theme="theme ?? undefined"
            :aria-label="$t('carousel.previous_slide_aria')"
            @click="emit('prev')"
        />
        <VCarouselProgress
            :progress="internalProgress"
            :theme="theme"
        />
        <VButton
            icon-name="arrow-right"
            :disabled="disabledNext"
            :theme="theme ?? undefined"
            :aria-label="$t('carousel.next_slide_aria')"
            @click="emit('next')"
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
