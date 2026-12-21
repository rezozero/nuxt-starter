// `useFetch` with the Roadiz `$fetch` (API base URL, locale, preview token) unless the caller passes its own.
// The function form runs on each call, inside the component setup the composables need.
export const useRoadizFetch = createUseFetch(callerOptions => ({
    $fetch: callerOptions.$fetch || useRoadizFetchFactory(),
}))
