# Assets

Everything that goes through the build (imported SVG, fonts, UI images) lives in `app/assets/`. `public/` holds only files served as-is at a fixed URL (favicon, `site.webmanifest`…).

## SVG and icons

SVG files come from Figma.

- **Icon**: `app/assets/images/icons/<name>.svg`, with `stroke` / `fill` set to `currentColor`, rendered by `<VIcon name="<name>" />`.
- **Logo, illustration**: an SVG import gives a URL by default (`defaultImport: 'url'` in `nuxt.config.ts`). Add `?component` when it has to be colored or animated, and color it through `currentColor` and `color`:

```vue
<script setup lang="ts">
import Logo from '~/assets/images/logo.svg?component'
</script>

<template>
    <Logo :class="$style.logo" />
</template>
```

- Inline SVG in a template only when it has to be manipulated (animated, a path targeted). An SVG served as-is at a fixed URL can go in `public/`.

## Images

- `VRoadizImage` / `VRoadizMedia` render a Roadiz document, with an average-color placeholder (skipped for formats that are usually transparent); `VImg` wraps `@nuxt/image` with the Intervention Request provider.
- `sizes` uses the named breakpoints and tells the browser the rendered width at each one: `sizes="xs:100vw md:50vw lg:600px"`. With `VPictureSource`, sources carrying a `media` condition come first.
- Each `sizes` entry gives one file per density (`x1 x2`, the `@nuxt/image` default), and the browser multiplies the rendered width by the screen's pixel ratio to pick one. A fixed `px` image therefore needs no `densities` prop.
- `preload` (and its `fetchPriority: 'high'`) goes on the above-the-fold image only (LCP).
- A decorative image, whose meaning the neighbouring text carries, gets `alt=""`. The alternative text of a meaningful image is chosen in the component, from the editorial context, rather than taken implicitly from whatever the DAM holds.

## Fonts

- Self-hosted (GDPR): only the `woff2` web files are committed, in `app/assets/fonts/<family>/`. Sources (TTF, OTF) and licences stay out of the repository.
- Declared with the `font-face` mixin in `_fonts.scss`; families as variables in `variables/_fonts.scss`, used by name in components.
