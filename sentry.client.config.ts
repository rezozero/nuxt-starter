import * as Sentry from '@sentry/nuxt'
import { sentryDataCollection } from './shared/utils/sentry-data-collection'

const runtimeConfig = useRuntimeConfig()
const { sentry, site } = runtimeConfig.public

if (sentry?.dsn) {
    Sentry.init({
        dsn: sentry.dsn,
        environment: site.env,
        dataCollection: sentryDataCollection,
    })
}
