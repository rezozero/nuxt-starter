type SentrySdk = typeof import('~/utils/sentry/sdk')
type CaptureHint = Parameters<SentrySdk['captureException']>[1]

interface SentryOptions {
    dsn: string
    environment?: string
}

interface QueuedError {
    error: unknown
    hint?: CaptureHint
}

// Errors raised before the SDK is loaded, replayed once it is initialised.
const queue: QueuedError[] = []
let options: SentryOptions | undefined
let sdk: SentrySdk | undefined
let loading: Promise<void> | undefined
// No DSN, or the SDK failed to load: errors are dropped instead of queued.
let disabled = false

const onError = (event: ErrorEvent) => captureError(event.error ?? event.message, {
    mechanism: { handled: false, type: 'auto.browser.global_handlers.onerror' },
})
const onUnhandledRejection = (event: PromiseRejectionEvent) => captureError(event.reason, {
    mechanism: { handled: false, type: 'auto.browser.global_handlers.onunhandledrejection' },
})

function removeGlobalHandlers() {
    window.removeEventListener('error', onError)
    window.removeEventListener('unhandledrejection', onUnhandledRejection)
}

/**
 * Sets the SDK options, before any `captureError`. Without a DSN, Sentry is disabled.
 * Until the SDK installs its own global handlers, uncaught errors and rejections are captured here.
 */
export function configureSentry(value: SentryOptions | undefined) {
    if (import.meta.server) return

    if (!value?.dsn) {
        disabled = true
        queue.length = 0
        return
    }

    options = value
    window.addEventListener('error', onError)
    window.addEventListener('unhandledrejection', onUnhandledRejection)

    if (queue.length) void loadSentry()
}

/**
 * Reports an error to Sentry. Until the SDK is loaded, the error is queued and the SDK is loaded:
 * the error may come before the app is ready, or keep it from mounting.
 */
export function captureError(error: unknown, hint?: CaptureHint) {
    if (import.meta.server || disabled) return

    if (sdk) {
        sdk.captureException(error, hint)
        return
    }

    queue.push({ error, hint })
    void loadSentry()
}

/** Loads the SDK once, initialises it, then reports the queued errors. */
export function loadSentry(): Promise<void> {
    const sentryOptions = options

    // Not configured yet: `configureSentry` loads the SDK if errors are queued.
    if (!sentryOptions) return Promise.resolve()

    loading ??= import('~/utils/sentry/sdk')
        .then((module) => {
            module.init({ ...sentryOptions, dataCollection: sentryDataCollection })
            sdk = module
            queue.splice(0).forEach(({ error, hint }) => module.captureException(error, hint))
        })
        .catch(() => {
            // Chunk blocked or unavailable: nothing to report with, don't keep the errors around.
            disabled = true
            queue.length = 0
        })
        .finally(removeGlobalHandlers)

    return loading
}
