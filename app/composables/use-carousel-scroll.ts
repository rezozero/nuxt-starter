import type { MaybeRefOrGetter, Ref } from 'vue'

/**
 * Provides carousel JS scroll state and controls
 * for a native scroll container using scroll-snap.
 */
export const useCarouselScroll = (options: {
    element: Ref<HTMLElement | null>
    isDragging?: Ref<boolean>
    // Scroll axis, read fresh on every call so it can follow a responsive prop
    axis?: Ref<'x' | 'y'>
    // Fraction of the distance to the adjacent slide that a drag must exceed to reach it
    dragThreshold?: MaybeRefOrGetter<number>
}) => {
    const { element, isDragging } = options
    const isX = () => (options.axis?.value ?? 'x') === 'x'
    const canPrev = ref(false)
    const canNext = ref(false)
    const currentIndex = ref(0)
    const progress = ref(0)
    const slideCount = ref(0)
    const snapCount = ref(0)
    const isSnapping = ref(false)

    let cachedOffsets: number[] = []
    // Identifies the last programmatic scroll, so an older one can't end the snapping state of a newer one
    let scrollId = 0

    const cacheLayout = (): void => {
        const el = element.value
        if (!el) return
        const children = Array.from(el.children) as HTMLElement[]
        const offsetOf = (c: HTMLElement) => isX() ? c.offsetLeft : c.offsetTop
        const firstOffset = children[0] ? offsetOf(children[0]) : 0
        cachedOffsets = children.map(c => offsetOf(c) - firstOffset)
        slideCount.value = children.length
    }

    /**
     * Update scroll states when the container scrolls
     */
    const onScroll = (): void => {
        const el = element.value
        if (!el) return

        const scrollPos = isX() ? el.scrollLeft : el.scrollTop
        const clientSize = isX() ? el.clientWidth : el.clientHeight
        const scrollSize = isX() ? el.scrollWidth : el.scrollHeight

        // canPrev, canNext
        canPrev.value = scrollPos > 1
        canNext.value = scrollPos + clientSize < scrollSize - 1

        // progress
        const scrollable = scrollSize - clientSize
        progress.value = !canNext.value ? 1 : scrollable > 0 ? scrollPos / scrollable : 0

        // Cap offsets at maxScroll so the last slide acts as a virtual snap point
        const maxScroll = scrollable
        let closest = 0
        let minDiff = Infinity
        for (let i = 0; i < cachedOffsets.length; i++) {
            const diff = Math.abs(Math.min(cachedOffsets[i] ?? 0, maxScroll) - scrollPos)
            if (diff < minDiff) {
                minDiff = diff
                closest = i
            }
        }
        // During a programmatic scroll the index stays on its target, so it doesn't go
        // through the slides in between (the model would then restart from one of them)
        if (!isSnapping.value) currentIndex.value = closest

        // Number of distinct positions actually reachable by scrolling (i.e. slides
        // still left to reveal), as opposed to the raw slide count: several trailing
        // slides can share the same capped offset once there's no more room to scroll.
        const lastReachable = cachedOffsets.findIndex(offset => offset >= maxScroll)
        snapCount.value = (lastReachable === -1 ? cachedOffsets.length - 1 : lastReachable) + 1
    }

    /**
     * Scroll to a specific slide index
     */
    const scrollToIndex = (index: number, behavior: ScrollBehavior = 'smooth'): void => {
        cacheLayout()
        const el = element.value
        if (!el) return
        const targetScroll = cachedOffsets[index]
        if (targetScroll == null) return
        currentIndex.value = index
        const currentPos = isX() ? el.scrollLeft : el.scrollTop
        const maxScroll = isX() ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight
        // The trailing slides can't scroll further than the end: no scroll, so no `scrollend` either
        if (behavior === 'smooth' && Math.abs(currentPos - Math.min(targetScroll, maxScroll)) < 1) return

        el.scrollTo({ [isX() ? 'left' : 'top']: targetScroll, behavior })

        if (behavior === 'smooth') {
            const id = ++scrollId
            isSnapping.value = true
            const clear = (): void => {
                if (id !== scrollId) return
                scrollId++
                isSnapping.value = false
                el.removeEventListener('scrollend', clear)
                // Back to the position actually reached (ex: the user scrolled meanwhile)
                onScroll()
            }
            // `scrollend` isn't Baseline Widely available yet: the timeout covers the browsers without it
            el.addEventListener('scrollend', clear, { once: true })
            setTimeout(clear, 800)
        }
    }

    // On drag release, move to the adjacent slide as soon as the drag exceeds
    // the threshold, otherwise snap to the closest slide
    if (isDragging) {
        let dragStartIndex = 0
        let dragStartPos = 0

        watch(isDragging, (dragging) => {
            const el = element.value
            if (!el) return
            const scrollPos = isX() ? el.scrollLeft : el.scrollTop

            if (dragging) {
                dragStartIndex = currentIndex.value
                dragStartPos = scrollPos
                return
            }

            const delta = scrollPos - dragStartPos
            const direction = Math.sign(delta)
            let target = currentIndex.value

            if (target === dragStartIndex && direction !== 0) {
                const clientSize = isX() ? el.clientWidth : el.clientHeight
                const maxScroll = (isX() ? el.scrollWidth : el.scrollHeight) - clientSize
                const offsetAt = (i: number) => Math.min(cachedOffsets[i] ?? 0, maxScroll)
                const step = Math.abs(offsetAt(dragStartIndex + direction) - offsetAt(dragStartIndex)) || clientSize

                if (Math.abs(delta) > step * toValue(options.dragThreshold ?? 0.15)) {
                    target = dragStartIndex + direction
                }
            }

            scrollToIndex(Math.max(0, Math.min(target, snapCount.value - 1)))
        })
    }

    onMounted(() => {
        cacheLayout()
        onScroll()
    })

    const updateLayout = (): void => {
        cacheLayout()
        onScroll()
    }

    useResizeObserver(element, updateLayout)
    // Slides added or removed later don't always resize the list (ex: its width is set by its parent)
    useMutationObserver(element, updateLayout, { childList: true })

    return {
        canPrev,
        canNext,
        currentIndex,
        progress,
        slideCount,
        snapCount,
        isSnapping,
        onScroll,
        scrollToIndex,
    }
}
