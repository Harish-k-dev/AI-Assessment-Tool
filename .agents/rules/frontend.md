---
trigger: model_decision
description: "Apply whenever editing TypeScript frontend files, Tailwind configs, design tokens, UI components, or accessibility specs."
---
# Frontend Agent Rules (for Antigravity and any AI coding tool)

Read this file, the Design System, and the Frontend Architecture before writing any UI code.

## Stack

Next.js 14 (App Router), TypeScript (strict), Tailwind CSS 3, shadcn/ui, lucide-react, React Hook Form with Zod, TanStack Query. Do not add other UI libraries.

## Hard rules

1. **Colours come from tokens only.** Use classes such as `bg-primary`, `text-fg`, `border-border`. Never write a hex value or a Tailwind palette colour such as `bg-red-500`.
2. **Status styling comes from `lib/status.ts`.** Never hand-pick badge colours.
3. **All API calls go through `lib/api.ts` and the hooks in `lib/queries/`.** No `fetch` inside components.
4. **Never compute or infer marks in the browser.** Show only what the API returns.
5. **Students never see unreleased data.** Do not build any student screen that reads evaluation or AI data. The result page calls `/me/assignments/{id}/result` only.
6. **Do not show the words AI, model, confidence or flagged to students** unless the API returns `show_ai_label: true`.
7. **Role routing.** Admin pages live under `/admin`, faculty under `/faculty`, students under `/student`. Guard each layout by role.
8. **Every screen has loading, empty, error and success states** as listed in the Screen Specifications.
9. **Accessibility is part of done.** Labels on all inputs, focus visible, keyboard operable, tables with headers, colour never the only signal.
10. **Sentence case copy**, button text as verbs, no all-caps labels.
11. Coding assignment screens are out of scope. Do not build them.

## Working style

- Build one screen at a time, in the order of the Task Plan.
- Reuse components from the Component Library before creating new ones. If a new component is needed, add it to the library first.
- Keep components under about 150 lines. Split when larger.
- Forms use React Hook Form with a Zod schema that mirrors the API spec.
- Keep server state in TanStack Query. Keep local UI state in the component.
- Ask before adding a dependency.
- Explain any deviation from the documents before making it.

## Definition of done for a screen

1. Matches the wireframe and states in the Screen Specifications.
2. Uses tokens and shared components only.
3. Works at 375, 768 and 1280 px widths.
4. Works in light and dark mode.
5. Passes the accessibility checklist.
6. No console errors. Types check. Lint passes.

