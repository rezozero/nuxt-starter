import type { init } from '@sentry/nuxt'

type DataCollection = NonNullable<NonNullable<Parameters<typeof init>[0]>['dataCollection']>

const PERSONAL_DATA_KEYS = { deny: ['forwarded', '-ip', 'remote-', 'via', '-user'] }

/**
 * Sentry v11 collects user info, cookies, headers and bodies when `dataCollection` is unset.
 * Keep the v10 baseline (`sendDefaultPii: false`) so no personal data leaves without an explicit choice (GDPR).
 * @see https://docs.sentry.io/platforms/javascript/configuration/options/#dataCollection
 */
export const sentryDataCollection: DataCollection = {
    userInfo: false,
    cookies: false,
    httpHeaders: {
        request: PERSONAL_DATA_KEYS,
        response: PERSONAL_DATA_KEYS,
    },
    httpBodies: [],
    urlQueryParams: PERSONAL_DATA_KEYS,
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    graphQL: { document: false, variables: false },
}
