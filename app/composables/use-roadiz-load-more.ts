import type { HydraCollection, JsonLdObject, RoadizNodesSources, RoadizRequestParams } from '@roadiz/types'
import * as Sentry from '@sentry/nuxt'
import { isNavigationFailure, NavigationFailureType } from 'vue-router'
import type { Ref, ShallowRef } from 'vue'
import { hash } from 'ohash'
import { encodeUrlParams } from '~/utils/url'
import SearchParam from '~/constants/search-param'

export type UseLoadMoreOptions<ParamsT> = {
    url: string
    element: Ref<HTMLElement | undefined>
    params?: Ref<ParamsT> | ParamsT
}

const ITEMS_PER_PAGE = 12

type CacheTagsContainer<T> = T & { cacheTags?: string }

export async function useRoadizLoadMore<
    ItemT extends JsonLdObject = RoadizNodesSources,
    ParamsT extends RoadizRequestParams = RoadizRequestParams,
>(options: UseLoadMoreOptions<ParamsT>) {
    type PageData = HydraCollection<ItemT>
    const itemsPerPage = computed(() => toValue(options.params)?.itemsPerPage || ITEMS_PER_PAGE)
    // Empty slots are the pages not loaded yet (e.g. the pages before the current one, from the `page` query)
    const pages = ref<(ShallowRef<PageData | null> | undefined)[]>([])
    const lastPageIndex = computed(() => Math.max(pages.value.length - 1, 0))
    const lastPage = computed(() => pages.value[lastPageIndex.value]?.value)

    const isPending = computed(() => lastPage.value === null)
    // True when a page failed to load (e.g. network down), until the next load starts.
    const hasError = ref(false)

    // ITEMS
    const items = computed(() => {
        const result: (ItemT | null)[] = []
        // if the last page is pending, don't show it, except if it's the only page
        const filteredPages = isPending.value && pages.value.length > 1 ? pages.value.slice(0, -1) : pages.value

        for (let i = 0, n = filteredPages.length; i < n; i++) {
            const page = filteredPages[i]?.value

            if (page?.['hydra:member']) {
                result.push(...page['hydra:member'])
            }
            else {
                result.push(...Array.from<null>({ length: itemsPerPage.value }).fill(null))
            }
        }

        return result
    })
    const totalItems = computed(() => {
        // Get the first totalItems from the last page.
        // During loading, the last page is null, so we need to go back in time.
        for (let i = pages.value.length - 1; i >= 0; i--) {
            const pageTotalItems = pages.value[i]?.value?.['hydra:totalItems']

            if (pageTotalItems) {
                return pageTotalItems
            }
        }

        return 0
    })
    const hasMoreItems = computed(() => totalItems.value && items.value.length < totalItems.value)

    watch(items, () => {
        if (import.meta.client && page.value > 1 && window.scrollY === 0) {
            scrollToCurrentPage()
        }
    })

    // PAGINATION
    const router = useRouter()
    const route = useRoute()
    const page = computed({
        get(): number {
            const pageQuery = route.query[SearchParam.PAGE]
            const value = Array.isArray(pageQuery) ? pageQuery[0] : pageQuery
            return parseInt(value || '') || toValue(options.params)?.page || 1
        },
        set(value: number) {
            router
                .replace({
                    path: route.path,
                    query: {
                        ...route.query,
                        [SearchParam.PAGE]: value > 1 ? value.toString() : undefined,
                    },
                })
                .catch((error) => {
                    if (
                        !isNavigationFailure(error, NavigationFailureType.duplicated)
                        && !isNavigationFailure(error, NavigationFailureType.cancelled)
                    ) {
                        throw new Error(error)
                    }
                })
        },
    })

    // When the page changes, load the page.
    watch(page, () => {
        loadPage(page.value)
    })

    if (isRef(options.params)) {
        watch(options.params, (current, old) => {
            if (JSON.stringify(current) === JSON.stringify(old)) {
                return
            }

            pages.value = []
            loadPage(page.value)
        })
    }

    // LOAD PAGE
    const roadizFetch = useRoadizFetchFactory()

    async function loadPage(pageIndex: number) {
        if (pages.value[pageIndex - 1]) {
            return
        }

        const params = {
            ...toValue(options.params),
            page: pageIndex,
            itemsPerPage: itemsPerPage.value,
        }
        const key = hash(options.url + encodeUrlParams(params))

        hasError.value = false

        const pageData = shallowRef<PageData | null>(null)
        const newPages = pages.value?.slice()

        newPages[pageIndex - 1] = pageData
        pages.value = newPages

        if (import.meta.server) {
            const nuxtApp = useNuxtApp()
            const cacheTagsKey = useRuntimeConfig().public.cacheTags?.key
            const { data } = await useRoadizFetch<CacheTagsContainer<PageData>, unknown>(options.url, {
                params,
                key,
                deep: false,
                pick: ['hydra:member', 'hydra:totalItems'],
                onResponse({ response }) {
                    if (cacheTagsKey && response._data) {
                        // temp assign cacheTags to response._data for useCacheTags()
                        const cacheTagsHeader = response.headers.get(cacheTagsKey)
                        if (cacheTagsHeader) {
                            response._data.cacheTags = cacheTagsHeader
                        }
                    }
                },
            })

            // keep Nuxt context for useCacheTags()
            nuxtApp.runWithContext(() => {
                useCacheTags(data.value?.cacheTags)
                delete data.value?.cacheTags // remove the temp cacheTags property
            })

            pageData.value = data.value ?? null
        }
        else {
            const { data } = useNuxtData<PageData>(key)

            try {
                pageData.value
                    = data.value
                        || (await roadizFetch<PageData>(options.url, {
                            params,
                        }))
            }
            catch (error) {
                // Without this, the page would stay pending forever (spinner, disabled "load more").
                if (removePage(pageIndex, pageData)) {
                    hasError.value = true
                }

                Sentry.captureException(error)
            }
        }
    }

    // Removes a page that failed to load, so it can be requested again (scroll, "load more" or retry).
    // Returns false when the page does not belong to the list anymore.
    function removePage(pageIndex: number, pageData: ShallowRef<PageData | null>) {
        // The list has been reset in the meantime (e.g. new params): the page does not belong to it anymore.
        if (pages.value[pageIndex - 1] !== pageData) return false

        const newPages = pages.value.slice()

        newPages[pageIndex - 1] = undefined

        // Trailing empty slots would be rendered as placeholders, with nothing to load them.
        while (newPages.length && !newPages[newPages.length - 1]) newPages.pop()

        pages.value = newPages

        return true
    }

    let scrollDirection = 1
    let storedScrollY = 0
    const itemElements = ref<HTMLElement[]>([])

    onMounted(() => {
        storedScrollY = window.scrollY

        updateItemElements()

        if (page.value > 1 && window.scrollY === 0) {
            scrollToCurrentPage()
        }

        useMutationObserver(options.element, updateItemElements, { childList: true })

        useIntersectionObserver(itemElements, onIntersectionObserverChange, {
            threshold: Array(5)
                .fill(0)
                .map((_value, index) => (1 / 4) * index),
        })
    })

    function onIntersectionObserverChange(entries: IntersectionObserverEntry[]) {
        const scrollY = window.scrollY

        scrollDirection = scrollY === storedScrollY ? scrollDirection : scrollY < storedScrollY ? -1 : 1
        storedScrollY = scrollY

        entries.forEach((entry) => {
            if (!entry.isIntersecting) return

            const index = itemElements.value.indexOf(entry.target as HTMLElement)
            const itemPage = Math.ceil((index + 1) / itemsPerPage.value)

            loadPage(itemPage)

            if (
                (itemPage < page.value && scrollDirection === -1 && entry.intersectionRatio < 0.5)
                || (itemPage > page.value && scrollDirection === 1 && entry.intersectionRatio > 0.5)
            ) {
                page.value = itemPage
            }
        })
    }

    function updateItemElements() {
        itemElements.value = [...(options.element.value?.children || [])] as HTMLElement[]
    }

    function scrollToCurrentPage() {
        const element = itemElements.value[(page.value - 1) * itemsPerPage.value]

        if (!element) return

        element.scrollIntoView()
    }

    if (import.meta.server) {
        // On server side, we need to load the current page before to render the component.
        await loadPage(page.value)
    }
    else {
        // On client side, we need to lazy load the current page AND display the skeleton immediately.
        loadPage(page.value)
    }

    return { items, page, hasMoreItems, loadPage, isPending, hasError, totalItems }
}
