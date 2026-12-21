<script lang="ts" setup>
const props = withDefaults(defineProps<{
    // Only for slideshows, not for scrolling lists: enables the carousel semantics and position announcements (APG)
    ariaLabel?: string
    listClassName?: string
    enableDrag?: boolean
    enableScroll?: boolean
    axis?: 'x' | 'y'
    // Fraction of a slide to drag (mouse) before moving to the adjacent one
    dragThreshold?: number
}>(), {
    enableDrag: true,
    enableScroll: true,
    axis: 'x',
    dragThreshold: 0.15,
})

// Index of the snap position: the parent writes it to move the carousel, the carousel writes it when the user scrolls
const index = defineModel<number>('index', { default: 0 })

defineSlots<{
    default(props: { itemClass: string | undefined }): unknown
    // Read-only state for the controls, rendered before the list (APG: controls come first)
    controls(props: { snapCount: number, progress: number, canPrev: boolean, canNext: boolean }): unknown
}>()

const list = ref<HTMLUListElement | null>(null)

const enableDragRef = toRef(props, 'enableDrag')
const axisRef = toRef(props, 'axis')

// Prevent the scroll (touch and wheel) when the prop "enableScroll" is false
const preventScroll = (event: Event) => event.preventDefault()
watchEffect((onCleanup) => {
    const element = list.value
    if (!element || props.enableScroll) return
    element.addEventListener('wheel', preventScroll, { passive: false })
    element.addEventListener('touchstart', preventScroll, { passive: false })
    onCleanup(() => {
        element.removeEventListener('wheel', preventScroll)
        element.removeEventListener('touchstart', preventScroll)
    })
})

// Drag with a mouse pointer, touch devices use the native scroll
const { isDragging } = useCarouselDrag({ element: list, enableDrag: enableDragRef, axis: axisRef })

// Scroll state and controls (touch and mouse devices)
const {
    canPrev,
    canNext,
    currentIndex,
    progress,
    snapCount,
    isSnapping,
    onScroll,
    scrollToIndex,
} = useCarouselScroll({
    element: list,
    isDragging,
    axis: axisRef,
    dragThreshold: () => props.dragThreshold,
})

// "Rubber band" effect when dragging past the first or last slide (mouse devices only)
useCarouselOverscroll({ element: list, isDragging, axis: axisRef })

// MODEL
// The scroll position is the source of truth: the model follows it,
// and only a value it does not hold yet scrolls the list
watch(currentIndex, value => index.value = value)

watch(index, (value) => {
    // Not measured yet: the mount scrolls to the model
    if (value === currentIndex.value || !snapCount.value) return

    const target = Math.max(0, Math.min(value, snapCount.value - 1))
    // Out of the reachable positions: give the model the closest one back
    if (target !== value) index.value = target
    else scrollToIndex(target)
})

onMounted(() => {
    if (index.value > 0) scrollToIndex(Math.min(index.value, snapCount.value - 1), 'instant')
})

const { t } = useI18n()

// Count reachable positions, not slides: the trailing slides share the last one, so the
// announced index would never reach a slide count
const liveText = computed(() => snapCount.value > 1
    ? t('carousel.progress', { index: currentIndex.value + 1, length: snapCount.value })
    : '')

defineExpose({ list, scrollToIndex })
</script>

<template>
    <div
        :role="ariaLabel ? 'group' : undefined"
        :aria-roledescription="ariaLabel ? $t('carousel.roledescription') : undefined"
        :aria-label="ariaLabel"
    >
        <div
            v-if="ariaLabel"
            class="visually-hidden"
            aria-live="polite"
            aria-atomic="true"
        >
            {{ liveText }}
        </div>
        <slot
            name="controls"
            :snap-count="snapCount"
            :progress="progress"
            :can-prev="canPrev"
            :can-next="canNext"
        />
        <!-- Focusable once it overflows, so the arrow keys scroll it natively: Safari never makes
             a scroll container focusable, other browsers only when it holds no focusable element -->
        <ul
            ref="list"
            :tabindex="canPrev || canNext ? 0 : undefined"
            :class="[
                $style.list,
                (isDragging || isSnapping) && $style['list--dragging'],
                !enableDrag && $style['list--drag-disabled'],
                axis === 'y' && $style['list--axis-y'],
                listClassName,
            ]"
            @scroll.passive="onScroll"
            @dragstart.prevent
        >
            <slot :item-class="$style.item" />
        </ul>
    </div>
</template>

<style lang="scss" module>
.list {
    display: var(--v-carousel-list-display, flex);
    height: var(--v-carousel-list-height, auto);
    padding: var(--v-carousel-list-padding, 0);
    margin: 0;
    gap: var(--v-carousel-gap, var(--gutter));
    list-style: none;
    overflow-x: auto;
    scroll-padding: var(--v-carousel-list-scroll-padding, 0);
    scroll-snap-type: var(--v-carousel-scroll-snap-type, x mandatory);
    scrollbar-width: none;

    &::-webkit-scrollbar {
        display: none;
    }

    // Inside the list: a parent often clips the overflow around a carousel
    &:focus-visible {
        outline-offset: var(--v-carousel-list-outline-offset, -2px);
    }

    &--dragging {
        scroll-snap-type: none !important;

        * {
            cursor: grabbing;
        }
    }

    &--drag-disabled {
        cursor: default;
        touch-action: none;
    }

    &--axis-y {
        overflow: hidden auto;
        flex-direction: column;
        scroll-snap-type: var(--v-carousel-scroll-snap-type, y mandatory);
    }
}

.item {
    width: var(--v-carousel-item-width, 100%);
    min-width: var(--v-carousel-item-min-width);
    height: var(--v-carousel-item-height, auto);
    flex: 0 0 auto;
    scroll-snap-align: start;

    & > * {
        user-select: var(--v-carousel-item-user-select, none);
    }
}
</style>
