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

// Index asked while the list can't be measured (hidden, or its slides not rendered yet):
// applied without animation as soon as it can, the model keeps it until then
let pendingIndex: number | null = index.value > 0 ? index.value : null

function isMeasurable() {
    const element = list.value
    if (!element?.children.length) return false
    return (props.axis === 'x' ? element.clientWidth : element.clientHeight) > 0
}

function applyPendingIndex() {
    if (pendingIndex === null || !isMeasurable()) return

    const target = Math.max(0, Math.min(pendingIndex, snapCount.value - 1))
    pendingIndex = null
    scrollToIndex(target, 'instant')
    // The list may already be on the target: the model doesn't get it back from the scroll
    index.value = target
}

watch(currentIndex, (value) => {
    if (pendingIndex === null) index.value = value
})

watch(index, (value) => {
    if (value === currentIndex.value && pendingIndex === null) return

    if (!isMeasurable()) {
        pendingIndex = value
        return
    }

    pendingIndex = null
    const target = Math.max(0, Math.min(value, snapCount.value - 1))
    // Out of the reachable positions: give the model the closest one back
    if (target !== value) index.value = target
    else scrollToIndex(target)
})

// After the scroll composable's own observers, so the layout is already measured
onMounted(applyPendingIndex)
watch(snapCount, applyPendingIndex, { flush: 'post' })
useResizeObserver(list, applyPendingIndex)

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
            :tabindex="enableScroll && (canPrev || canNext) ? 0 : undefined"
            :class="[
                $style.list,
                (isDragging || isSnapping) && $style['list--dragging'],
                !enableDrag && $style['list--drag-disabled'],
                axis === 'y' && $style['list--axis-y'],
                !enableScroll && $style['list--scroll-disabled'],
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

    // Only the swipe along the carousel axis is blocked: the page still scrolls from the carousel
    &--drag-disabled {
        cursor: default;
        touch-action: pan-y;
    }

    &--axis-y {
        overflow: hidden auto;
        flex-direction: column;
        scroll-snap-type: var(--v-carousel-scroll-snap-type, y mandatory);

        &.list--drag-disabled {
            touch-action: pan-x;
        }
    }

    // No user scroll (wheel, touch, keyboard), the controls and the mouse drag still scroll the list
    &--scroll-disabled {
        overflow: hidden;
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
