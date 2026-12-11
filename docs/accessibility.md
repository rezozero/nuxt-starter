# Accessibility

RGAA compliance is required at delivery. When sources disagree: **RGAA > WCAG > WAI-ARIA > APG / DSFR**. The RGAA test of a criterion settles a doubt; a technique found elsewhere applies only if it traces back to one of these sources.

- [RGAA 4.1.2 criteria and tests](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/) and its [glossary](https://accessibilite.numerique.gouv.fr/methode/glossaire/)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [Understanding WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/)
- [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/)
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/): non-normative, checked with a screen reader before relying on it
- [DSFR components](https://www.systeme-de-design.gouv.fr/): a reference implementation of compliant components

This page covers what is specific to the starter; its examples are not exhaustive. For a common pattern (accordion, tabs, menu, dialog, combobox…), the [APG patterns](https://www.w3.org/WAI/ARIA/apg/patterns/) are the reference when in doubt, within the hierarchy above.

## What the starter provides

- `.visually-hidden` (global, `_common.scss`) for text meant for screen readers only.
- `VModal` on a native `<dialog>`, form components (`VForm`, `VInput`…) with their labels and error messages wired.

## Focus

`_common.scss` sets a global `*:focus-visible` outline colored by the theme's `--content-on_light-primary` (falling back to `currentColor`), so it follows the theme. A component overrides it only where that outline is not visible enough on its own background.

## Check before a pull request

On desktop and mobile, at every breakpoint the change touches:

- contrasts computed, not judged by eye;
- focus visible on every background;
- keyboard path through menus, anchors, tabs, carousels, modals and forms;
- status messages announced;
- zoom at 200 % and a 320 px wide viewport.
