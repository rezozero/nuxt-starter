# AGENTS.md

Nuxt 4 SSR starter rendering a headless Roadiz CMS. Client projects are created from it, so every convention here becomes theirs. Humans start with `README.md`.

This project's Baseline target is Baseline Widely available.

## Sources of truth

Read these files rather than relying on a copy:

- `package.json`: versions, scripts, dependencies.
- `eslint.config.mjs` (lint **and** formatting) and `stylelint.config.ts`. `pnpm lint-fix` applies both.
- `nuxt.config.ts`: modules, runtime config, component registration. `.env.sample`: environment variables.
- `types/roadiz.d.ts` is exported from Roadiz: replace it with a fresh export instead of editing it.

## Done

A task is done when `pnpm lint`, `pnpm typecheck` and `pnpm test` pass. CI runs the same three.

## Rules for every change

- **Start from the existing code.** Before writing a component, composable, util or style, find how the starter already meets the same need, then reuse or extend it: `V*` components through their `--v-*` custom properties, SCSS mixins, composables. A new pattern comes with its reason in the PR description.
- **Native first.** HTML and CSS before JavaScript, a browser API before a dependency, within the Baseline target.
- **Figma** is the only source of design values: colors, typography, spacing, breakpoints, SVG. Ask for a missing value. A value borrowed from the code meanwhile is flagged in the PR.
- **UI text** lives in i18n keys, including `aria-*` labels, iframe `title` and visually hidden text.
- **Scope**: one topic per change. Unrelated files and formatting stay as they are.
- Code, comments, docs and commit messages are in English.

## Translations

`pnpm xilo` regenerates `i18n/locales/nuxt.*.json` from Xilofone and overwrites them. To add or change a key, edit every `nuxt.*.json`, then tell the developer to report the same key in Xilofone, or the next `pnpm xilo` erases it.

## Read when the task touches

- Routing, Roadiz blocks, data fetching, cache, consent, environment → `docs/architecture.md`
- Creating, splitting or naming a component → `docs/components.md`
- Styles: CSS Modules, SCSS, breakpoints, units → `docs/styles.md`
- Images, SVG, icons, fonts → `docs/assets.md`
- Interactive elements, forms, focus, motion → `docs/accessibility.md`
- Tables in Roadiz Markdown fields → `docs/markdown-tables.md`
- Commits and pull requests → `CONTRIBUTING.md`
