# Components

## Reuse the starter first

| Need | Starter |
|---|---|
| Button, button link | `VButton`: `label` or default slot, `#icon` slot, `icon-name`, `size`, `theme`, `--v-button-*` properties |
| Roadiz link, document, external link | `VRoadizLink` (internal, external, file, `target` and `rel`) |
| Link to the home page | `NuxtLink` with `useHomePage().homePagePath` |
| Icon | `VIcon` (see `docs/assets.md`) |
| Roadiz image or media | `VRoadizImage` / `VRoadizMedia` (see `docs/assets.md`) |
| Date, date range | `VTime` / `useDateTimeFormat`; in an attribute, vue-i18n `d()` |
| Carousel | `VCarousel` + `VCarouselControls` / `VCarouselProgress` |
| Page anchors | `VAnchors` |
| Modal | `VModal` (native `<dialog>`) |
| Forms | `VForm`, `VInput`, `VSelect`, `VCheckbox`… |
| Rich text | `VMarkdown` |
| Theme | `VThemeProvider` / `useTheme` + the `theme-variants` mixin |
| Viewport condition in script | `useMinWidth('md')` (named breakpoints) |

Signs of a missed reuse: a native `<button>` styled locally, a `NuxtLink` re-coding the `|| '/'` fallback, `Intl.DateTimeFormat` in a component, a hand-written carousel.

## Naming

- `app/components/` is flat: `V` prefix, PascalCase filename (`VCarouselControls.vue`), no folder per atomic level.
- A sub-component is named after its parent and its role (`VCarousel` → `VCarouselControls`, `VCarouselProgress`).
- The name says what the component does, not where it sits: `VMainMenu` for the navigation, not `VHeader`.
- A base component meant to be extended exports its props (`vButtonProps` in `VButton`), so a derived component spreads them instead of redeclaring them (`VRoadizLinkButton`).
- Blocks follow `docs/architecture.md`.

## Minimal DOM

Every element has a semantic or layout reason to exist; a wrapper added only to hold a class is a sign to drop it. `<template>` groups a condition or loop without a node.

```html
<!-- Before -->
<div class="wrapper"><div class="inner"><p>Text</p></div></div>

<!-- After -->
<p>Text</p>
```

## Stories and tests

- One story per reusable component: `stories/app/components/<Component>/<Variant>.stories.vue`, updated when the component API changes. API calls are served by Nitro routes of the stories layer (`stories/server/api/`).
- A business rule in `app/utils/` gets a Vitest test in `tests/`; a fixed bug gets a regression test.
