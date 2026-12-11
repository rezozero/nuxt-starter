# Styles

Rules enforced by `stylelint.config.ts` are not repeated here: run `pnpm lint:css`.

## CSS Modules

Components use `<style lang="scss" module>` and reference classes through `$style`.

| Usage | Convention | Example |
|---|---|---|
| Root | `.root` | `$style.root` |
| Child | short semantic name | `.title`, `.label`, `.icon` |
| State modifier | `root--<state>` | `.root--open`, `.root--disabled` |
| Prop modifier | `root--<prop>-<value>` | `.root--size-md`, `.root--icon-last` |
| Theme | `theme-variants` mixin | `app/assets/scss/mixins/_theme.scss` |

Modifiers nest under their class with `&--`. Selectors stay flat (`.header {}` and `.logo {}` side by side); `:where()` keeps a reset at zero specificity. `:global()` is for third-party markup only.

### Custom properties are the component's API

A component exposes what can be customised as `--v-<component>-<property>` with a fallback:

```scss
.root {
    display: var(--v-button-display, inline-flex);
    color: var(--v-button-color, inherit);
}
```

To restyle a component from outside, set its custom property. Redeclaring the property itself competes with the component's own declaration, and the winner depends on stylesheet order across chunks:

```scss
.my-button {
    --v-button-display: flex;
}
```

Check the component's `<style>` block for the properties it exposes before overriding it.

## SCSS organisation

- `_resources.scss` is injected into every component (`additionalData` in `nuxt.config.ts`). It forwards variables, functions and mixins only: any CSS it outputs would be duplicated in every component.
- Global styles: `main.scss` (normalize, theme, grid, typography, fonts, transitions). Global files `@use` what they need, as the injection only reaches files processed by Vite.
- A component `@use`s the partials missing from `_resources.scss` (`@use 'assets/scss/mixins/theme' as *;`).

## Colors

- Primitives in `variables/_colors.scss` (variables2css export from Figma), tokens through the `color()` function, themes in `variables/_themes.scss`.
- A theme key reaches the CSS only if a source reads it by its full name (`var(--content-on_light-primary)`): the `theme-keys` module (`build/theme-keys.ts`) scans `app/` and drops the others. Write custom property names out in full; a key read only by CMS or API content goes in the module's `safelist` in `nuxt.config.ts`. A dynamically built name (`var(--button-#{$name})`) warns in dev and fails the build.
- Components reference tokens, never hexadecimal values. Transparency: `rgba($color-x, 0.15)`.
- A Sass value in a custom property is interpolated: `--v-button-background-color: #{$color-x};`.

## Typography

- Scale mixins in `mixins/_typography.scss` (`text-h1` to `text-h5`, `text-body`, `text-body-s`), with matching global classes in `_typography.scss`. Sizes come from the Figma text styles; per-breakpoint variants exist only when the project's Figma styles define them.
- A component includes the mixin and adds only what is its own:

```scss
.title {
    @include text-h2;

    margin-block-end: 24px;
}
```

- What holds at every breakpoint goes through the global class in the template; what varies with the viewport goes through mixins in the component.

## Media queries

- **Mobile first**: the base rule targets mobile, `@include media('>=md')` adds on top.
- Nested in the rule they modify.
- Named breakpoints from `variables/_breakpoints.scss`.

```scss
.root {
    padding-block: 40px;

    @include media('>=md') {
        padding-block: 80px;
    }
}
```

## Units and layout

- Write `px`: `postcss-pxtorem` converts them to `rem`, so sizes follow the user's text size. Integer values only, `letter-spacing` included.
- Uppercase `PX` is intentional: `postcss-pxtorem` skips it, so the value stays in pixels when it must not scale with the text size (hairline borders, fixed third-party widths such as the captcha). Keep it; do not lowercase it.
- Widths and columns come from the grid (`--grid-width`, `--grid-columns`, `--gutter`, `grid` / `grid-container` mixins); fluid sizes from `fluid-clamp((md: 48px, xxl: 77px))`, `property-fluid`, `font-size-fluid`. Image `sizes` attributes keep their `vw`; CSS uses these helpers instead.
- Spacing: `_spacings.scss`. Radius: `_radius.scss`. Component sizes: `sizes` mixin + `css-vars-map`.
- **Style in CSS, not JS**: states are driven by classes, attributes and custom properties. A style computed from client-side measurements differs between the server and client renders and causes layout shift.
