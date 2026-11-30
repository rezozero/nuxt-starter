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

## Naming and splitting

- `app/components/` is flat: `V` prefix, PascalCase filename (`VCardList.vue`). Blocks follow `docs/architecture.md`.
- One component per responsibility; DOM repeated in several places becomes a component.
- A component growing past a few hundred lines splits into sub-components named by role (`VGallery` → `VGalleryCard`, `VGalleryTabs`).
- The name says what the component does, not where it sits (`VMainMenu`, not `VHeader`).

## Writing

- `<script setup lang="ts">`, typed `defineProps` / `defineEmits`, `defineModel` for `v-model`.
- Let TypeScript infer (`ref(0)`, `computed`, return values). Annotate the contracts only: props, emits, public signatures, empty refs (`ref<HTMLElement | null>(null)`). `import type` for type-only imports.
- A base component meant to be extended exports its props (`vButtonProps`) so a derived component reuses them.
- Derived values live in `computed`; a complex class binding too:

```ts
const rootClasses = computed(() => [
    $style.root,
    props.disabled && $style['root--disabled'],
    props.size && $style[`root--size-${props.size}`],
])
```

- Heavy components load lazily (`<LazyVModal>`), heavy libraries through a dynamic `import()`.
- Styles: `docs/styles.md`.

## Minimal DOM

Every element has a semantic or layout reason to exist. Use the most specific HTML element, `<div>` / `<span>` when none fits, `<template>` to group a condition or loop without a node. Two or three nesting levels cover most components.

```html
<!-- Before -->
<div class="wrapper"><div class="inner"><p>Text</p></div></div>

<!-- After -->
<p>Text</p>
```

## Stories and tests

- One story per reusable component: `stories/app/components/<Component>/<Variant>.stories.vue`, updated when the component API changes.
- A business rule in `app/utils/` gets a Vitest test in `tests/`; a fixed bug gets a regression test.
