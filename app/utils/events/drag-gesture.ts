export type AxisType = 'x' | 'y' | 'xy'

export interface DragGestureState {
    xy: [number, number]
    delta: [number, number]
    initial: [number, number]
    distance: [number, number]
    tap: boolean
    active: boolean
    type: 'mouse' | 'touch' | 'pen'
}

type Options = {
    axis?: AxisType
    tapThreshold?: number
    /**
     * Filter which pointer types trigger the gesture.
     * Defaults to all types: ['mouse', 'touch', 'pen'].
     * Pass ['mouse'] to replicate the old pointer: 'mouse' behaviour (desktop-only drag).
     */
    pointerTypes?: Array<'mouse' | 'touch' | 'pen'>
    /**
     * Checked on pointerdown: when it returns false, the pointer is ignored (no capture taken).
     */
    enabled?: () => boolean
    onStart?: (state: DragGestureState) => void
    onMove?: (state: DragGestureState) => void
    onEnd?: (state: DragGestureState) => void
}

/**
 * Lightweight drag gesture handler using the Pointer Events API.
 * Requires touch-action: none on the target element for scroll prevention
 * on iOS Safari — no preventDefault needed.
 * Inspired by https://use-gesture.netlify.app/docs/state/
 */
export class DragGesture {
    private element: HTMLElement
    private axis: AxisType
    private tapThreshold: number
    private pointerTypes: Array<'mouse' | 'touch' | 'pen'>
    private enabled: () => boolean
    private onStartCallback?: (state: DragGestureState) => void
    private onMoveCallback?: (state: DragGestureState) => void
    private onEndCallback?: (state: DragGestureState) => void

    // Listeners bound for the instance lifetime (element) and for the current gesture only (window)
    private lifetime = new AbortController()
    private gesture: AbortController | null = null

    // Tracked pointer, null when no gesture is running
    private pointerId: number | null = null
    private type: DragGestureState['type'] = 'mouse'
    private startX = 0
    private startY = 0
    private lastX = 0
    private lastY = 0

    constructor(element: HTMLElement, options: Options = {}) {
        this.element = element
        this.axis = options.axis ?? 'xy'
        this.tapThreshold = options.tapThreshold ?? 5
        this.pointerTypes = options.pointerTypes ?? ['mouse', 'touch', 'pen']
        this.enabled = options.enabled ?? (() => true)
        this.onStartCallback = options.onStart
        this.onMoveCallback = options.onMove
        this.onEndCallback = options.onEnd

        const { signal } = this.lifetime

        element.addEventListener('pointerdown', this.onDown, { passive: true, signal })

        // For axis-locked gestures: non-passive touchmove to block native scroll
        // on the locked axis. touchmove fires before pointermove, so direction
        // is detected here first and preventDefault() is called when appropriate.
        // On the other axis the native scroll wins and the gesture is released right away:
        // iOS Safari doesn't always fire pointercancel (ex: once a touch-action none has been removed).
        if ((this.axis === 'x' || this.axis === 'y') && this.pointerTypes.includes('touch')) {
            const axis = this.axis
            let startX = 0
            let startY = 0
            let locked: 'x' | 'y' | null = null

            element.addEventListener('touchstart', (e: TouchEvent) => {
                const touch = e.touches[0]
                if (!touch) return
                startX = touch.clientX
                startY = touch.clientY
                locked = null
            }, { passive: true, signal })

            element.addEventListener('touchmove', (e: TouchEvent) => {
                if (!locked) {
                    const touch = e.touches[0]
                    if (touch) {
                        const dx = touch.clientX - startX
                        const dy = touch.clientY - startY
                        if (Math.abs(dx) > this.tapThreshold || Math.abs(dy) > this.tapThreshold) {
                            locked = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x'
                        }
                    }
                }
                if (locked === axis) e.preventDefault()
                else if (locked) this.end()
            }, { passive: false, signal })
        }
    }

    destroy(): void {
        this.lifetime.abort()
        // Silent: the owner is being torn down, no onEnd callback
        this.end(false)
    }

    // -------------------------------------- HANDLERS

    private onDown = (e: PointerEvent): void => {
        if (e.button !== 0) return
        if (!this.pointerTypes.includes(e.pointerType as DragGestureState['type'])) return
        if (this.pointerId !== null) return // already tracking a pointer
        if (!this.enabled()) return

        this.pointerId = e.pointerId
        this.type = e.pointerType as DragGestureState['type']
        this.startX = this.lastX = e.clientX
        this.startY = this.lastY = e.clientY

        // Everything after pointerdown is listened on window, so the gesture is tracked
        // and released wherever the pointer goes. Release listeners use the capture phase
        // so a stopPropagation can't hide them; blur covers a release missed during an alt-tab.
        this.gesture = new AbortController()
        const { signal } = this.gesture
        window.addEventListener('pointermove', this.onMove, { passive: true, signal })
        window.addEventListener('pointerup', this.onUp, { capture: true, signal })
        // pointercancel fires when the browser takes control (iOS system gesture, scroll takeover)
        window.addEventListener('pointercancel', this.onUp, { capture: true, signal })
        window.addEventListener('blur', () => this.end(), { signal })

        this.onStartCallback?.(this.state([0, 0], [0, 0], true))
    }

    private onMove = (e: PointerEvent): void => {
        if (e.pointerId !== this.pointerId) return

        // Lazy capture: setPointerCapture is deferred until movement exceeds tapThreshold.
        // Immediate capture suppresses the synthetic click event for taps — deferring
        // preserves it while still keeping the events over iframes or outside the window.
        if (!this.element.hasPointerCapture(e.pointerId)) {
            if (Math.hypot(e.clientX - this.startX, e.clientY - this.startY) < this.tapThreshold) return
            try {
                this.element.setPointerCapture(e.pointerId)
            }
            catch {
                // The element left the DOM (InvalidStateError) or the pointer is gone (NotFoundError)
                this.end()
                return
            }
        }

        let dx = e.clientX - this.lastX
        let dy = e.clientY - this.lastY
        let dsx = e.clientX - this.startX
        let dsy = e.clientY - this.startY

        if (this.axis === 'x') {
            dy = 0
            dsy = 0
        }
        else if (this.axis === 'y') {
            dx = 0
            dsx = 0
        }

        this.lastX = e.clientX
        this.lastY = e.clientY

        this.onMoveCallback?.(this.state([dx, dy], [dsx, dsy], true))
    }

    private onUp = (e: PointerEvent): void => {
        if (e.pointerId === this.pointerId) this.end()
    }

    /**
     * Single exit for the gesture (release, cancel, blur, destroy)
     */
    private end(notify = true): void {
        const pointerId = this.pointerId
        if (pointerId === null) return
        this.pointerId = null
        this.gesture?.abort()
        this.gesture = null
        if (this.element.hasPointerCapture(pointerId)) this.element.releasePointerCapture(pointerId)

        if (!notify) return
        this.onEndCallback?.(this.state([0, 0], [this.lastX - this.startX, this.lastY - this.startY], false))
    }

    private state(delta: [number, number], distance: [number, number], active: boolean): DragGestureState {
        return {
            xy: [this.lastX, this.lastY],
            delta,
            initial: [this.startX, this.startY],
            distance,
            tap: Math.hypot(distance[0], distance[1]) <= this.tapThreshold,
            active,
            type: this.type,
        }
    }
}
