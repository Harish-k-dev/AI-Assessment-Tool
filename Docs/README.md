# Frontend Document Pack

**Thiagarajar College of Engineering**  |  AI-assisted Assignment Evaluation Platform  |  Frontend, Version 1.0

## Contents

| File | Document | Purpose |
|---|---|---|
| 00_FRONTEND_AGENT_RULES | Frontend Agent Rules | Rules the AI coding tool follows on every UI task |
| 01_Design_System | Design System | Colour tokens, contrast, typography, layout, badges, copy |
| 02_Frontend_Architecture | Frontend Architecture | Stack, folders, auth guard, data fetching, errors, uploads |
| 03_Routes_and_Navigation | Routes and Navigation | Route map, menus, redirects |
| 04_Component_Library | Component Library | Every shared component with props and behaviour |
| 05_Screen_Specifications | Screen Specifications | 20 screens with wireframes, data, actions, states |
| 06_State_Data_and_API_Integration | State, Data and API | Types, screen to endpoint map, hooks, mock mode |
| 07_Accessibility_Responsive_and_QA | Accessibility, Responsive and QA | Checklists, breakpoints, test plan |
| 08_Frontend_Task_Plan | Frontend Task Plan | 31 tasks by week with done checks |

## Code files (in the code folder)

| File | Use |
|---|---|
| globals.css | Colour tokens for light and dark mode, base styles. Copy to `app/globals.css` |
| tailwind.config.ts | Maps tokens to Tailwind classes. Copy to the project root |
| tokens.json | The same palette as data, for design tools or tests |
| status.ts | Status labels and badge tones. Copy to `lib/status.ts` |
| api.ts | Request client. Copy to `lib/api.ts` |
| format.ts | Date and marks helpers. Copy to `lib/format.ts` |

## Reading order

1. Design System, then Frontend Architecture.
2. Routes and Navigation, then Component Library.
3. Screen Specifications and State, Data and API.
4. Accessibility and QA, then the Task Plan.
5. Copy the code files in and put the Agent Rules in the repo root.

## Palette summary

| Token | Light | Dark |
|---|---|---|
| primary | `#830000` | `#E07A7A` |
| secondary | `#102540` | `#9FB6D6` |
| accent | `#FFC000` | `#FFC000` |
| bg | `#F6F7F9` | `#0C1626` |
| surface | `#FFFFFF` | `#102540` |
| success | `#1E7B4F` | `#4FC38A` |
| warning | `#B87400` | `#FFC000` |
| danger | `#B3261E` | `#F08A84` |