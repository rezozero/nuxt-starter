# Architecture

How a Roadiz page reaches the browser, and the conventions around it. Module list and options: `nuxt.config.ts`. Environment variables: `.env.sample`.

## Rendering a Roadiz page

Roadiz owns the URLs. `app/pages/[...slug].vue` is the only content route:

```
HTTP request
  -> app/pages/[...slug].vue           definePageMeta({ i18n: false }): no Nuxt i18n route
    -> useRoadizWebResponse(route.path)
      -> error            -> showError()
      -> other canonical  -> navigateTo(url, { redirectCode: 301 })
      -> page component per entity type (VPageDefault…), picked with the guards of ~/utils/roadiz/entity
        -> VRoadizBlockFactory renders the blocks (getBlockCollection(webResponse.blocks))
```

- **Blocks** live in `app/blocks/`, registered globally because the CMS decides which one renders. A block is named after its Roadiz node type without the `NS` prefix (`NSContentBlock` → `ContentBlock.vue`). It receives `UseRoadizBlockProps` and reads its node with `useRoadizBlock<NSType>({ props })`.
- **Meta**: `useRoadizMeta()` then `usePageMeta()`, on the server and on client navigation.
- **Shared content** (menus, home page URL, header): `useCommonContentFetch()` in the layout, `useCommonContent()` everywhere else. Menus: `useRoadizMenu(walker)`.
- **API calls**: `useRoadizFetch` / `useRoadizFetchFactory`; Hydra collections through `useRoadizHydraCollectionFetch`. Browser and server API URLs can differ: see `README.md` § API, and keep the server URL out of rendered HTML.
- **Types**: `@roadiz/types` and `types/roadiz.d.ts` (exported from Roadiz). Types come from these, not from `any`.

## Cache

Server side only. `useCacheTags()` forwards the cache tags sent by the API, `useCommonCacheControl()` derives `Cache-Control` from the response `maxAge` (`@rezo-zero/nuxt-cache-control`). Pages are cached regardless of the visitor, so the server render holds nothing visitor-specific.

## Consent (GDPR)

GDPR compliance is required at delivery: a third-party resource reaches the browser only after consent.

- The consent platform is set by `NUXT_PUBLIC_CONSENT_PROVIDER` (`app/utils/consent/providers.ts`); `useConsent()` exposes the granted services, always empty on the server.
- Embeds (video, audio, maps, social) render through `VEmbedConsent`, which holds them until their service is granted.
- Fonts are self-hosted (see `docs/assets.md`).
- A new third-party service is added to the CMP configuration and to the project's processing and subcontractor registers.
- Known gap: `app/plugins/00.gtm.ts` loads Google Tag Manager without a consent check. Gate it through the CMP before enabling GTM on a project.

## Data placement

- A page keeps only the data shared by several components.
- Data used by one component is built in that component, from the entity (or `webResponse`) passed as a prop.
- Business rules are pure functions in `app/utils/` (tests: `docs/components.md`).

## Maintenance build

`pnpm generate:maintenance` builds a static page without JavaScript; the files it ignores are listed in `nuxt.config.ts` (`isGenerateMaintenance`).
