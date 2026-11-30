# Accessibility

RGAA compliance is required at delivery. When sources disagree: **RGAA > WCAG > WAI-ARIA > APG / DSFR**. The RGAA test of a criterion settles a doubt; a technique found elsewhere applies only if it traces back to one of these sources.

- [RGAA 4.1.2 criteria and tests](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/) and its [glossary](https://accessibilite.numerique.gouv.fr/methode/glossaire/)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) and [Understanding WCAG 2.2](https://www.w3.org/WAI/WCAG22/Understanding/)
- [WAI-ARIA 1.2](https://www.w3.org/TR/wai-aria-1.2/)
- [ARIA Authoring Practices Guide](https://www.w3.org/WAI/ARIA/apg/): non-normative, checked with a screen reader before relying on it

## Semantics and ARIA

- Native semantics first; ARIA only when no element or attribute expresses the role, state or relation.
- An action is a `<button>`, a modal a native `<dialog>` (`VModal`).
- Every state perceived visually is exposed to assistive technologies (`aria-expanded`, `aria-current`, `aria-invalid`…).
- Decorative content leaves the accessibility tree (`aria-hidden="true"`, `alt=""`).
- Text for screen readers only uses the global `.visually-hidden` class. Interactive and form elements stay in the accessibility tree: they are hidden visually with `.visually-hidden`, never with `display: none` or `visibility: hidden`.

```vue
<button :aria-expanded="isOpen" :aria-controls="panelId">
    {{ label }}
</button>
```

## Focus

- Every focusable element has a visible `:focus-visible` style, on every background:

```scss
&:focus-visible {
    outline: 2px solid var(--theme-color-content-primary, currentColor);
    outline-offset: 6px;
}
```

- Closing a modal or popover returns focus to the element that opened it.

## Motion

Animations respect `prefers-reduced-motion`: in CSS with the media query, in script with `usePreferredReducedMotion()` from VueUse.

## Forms

- Every field has a `<label>` linked by `for` / `id`.
- An error message is linked to its field with `aria-describedby`.

## Manual checks before a PR

Contrast, visible focus, keyboard path (menu, anchors, tabs, carousel, modals, forms), status messages, 200% zoom, 320px width. Tools: axe, WAVE, Ara.
