# Assets

Everything that goes through the build (imported SVG, fonts, UI images) lives in `app/assets/`. `public/` holds only files served as-is at a fixed URL (favicon, `site.webmanifest`…).

## SVG and icons

SVG files come from Figma.

- **Icon**: `app/assets/images/icons/<name>.svg`, with `stroke` / `fill` set to `currentColor`, rendered by `<VIcon name="<name>" />`.
- **Logo, illustration**: imported as a component, colored through `currentColor` and `color`:

```vue
<script setup lang="ts">
import Logo from '~/assets/images/logo.svg?component'
</script>

<template>
    <Logo :class="$style.logo" />
</template>
```

- Inline SVG in a template only when it has to be manipulated (animated, a path targeted).

## Images

- `VRoadizImage` / `VRoadizMedia` render a Roadiz document; `VImg` wraps `@nuxt/image` with the Intervention Request provider.
- `sizes` uses the named breakpoints and tells the browser the rendered width at each one: `sizes="xs:100vw md:50vw lg:600px"`. With `VPictureSource`, sources carrying a `media` condition come first.
- `preload` (and its `fetchPriority: 'high'`) goes on the above-the-fold image only (LCP).
- The alternative text of a meaningful image is chosen in the component, from the editorial context, rather than taken implicitly from whatever the DAM holds.

## Fonts

- Self-hosted (GDPR): `woff2` files in `app/assets/fonts/`, named `family-weight[-style]`.
- Declared with the `font-face` mixin in `_fonts.scss`; families as variables in `variables/_fonts.scss`, used by name in components.
