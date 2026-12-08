# Design System

Visual language for the TCE Assignment Evaluation Platform. The palette comes from tce.edu (maroon navigation bar, deep navy bands, amber announcements tab). Status colours and tints are additions for the app.

## 1. Principles

1. **Quiet and clear.** Marks, deadlines and reasons are the content. Colour supports meaning and never decorates.
2. **One strong colour per screen.** Maroon marks the main action. Navy carries structure and headings. Amber highlights things that need attention.
3. **Colour never works alone.** Every status has a text label and, where useful, an icon.
4. **Same pattern everywhere.** One badge, one table, one form style. Use the components in the Component Library.
5. **Accessible by default.** WCAG 2.1 AA contrast, visible focus, keyboard use, reduced motion respected.

## 2. Colour tokens

| Token | Light | Dark |
|---|---|---|
| `primary` | `#830000` | `#E07A7A` |
| `primary-hover` | `#6B0000` | `#EB9A9A` |
| `primary-fg` | `#FFFFFF` | `#0C1626` |
| `secondary` | `#102540` | `#9FB6D6` |
| `secondary-fg` | `#FFFFFF` | `#0C1626` |
| `accent` | `#FFC000` | `#FFC000` |
| `accent-fg` | `#102540` | `#102540` |
| `bg` | `#F6F7F9` | `#0C1626` |
| `surface` | `#FFFFFF` | `#102540` |
| `border` | `#D9D9D9` | `#2A3D5C` |
| `fg` | `#1B2433` | `#E8EDF5` |
| `muted-fg` | `#566074` | `#9AA7BD` |
| `success` | `#1E7B4F` | `#4FC38A` |
| `success-fg` | `#FFFFFF` | `#0C1626` |
| `warning` | `#B87400` | `#FFC000` |
| `warning-fg` | `#1A1100` | `#102540` |
| `danger` | `#B3261E` | `#F08A84` |
| `danger-fg` | `#FFFFFF` | `#0C1626` |
| `ring` | `#102540` | `#FFC000` |

Token roles:

| Token | Use |
|---|---|
| primary | Main buttons, active navigation, links on light surfaces |
| secondary | Headings, sidebar, secondary buttons, "Saved" and "Ready to review" badges |
| accent | Draft badge, due-soon highlight, announcement strip |
| bg, surface, border | Page background, cards and panels, dividers |
| fg, muted-fg | Body text, secondary text |
| success, warning, danger | Published and released, needs review, errors and late |
| ring | Keyboard focus outline |

Rules:
- Maroon is for navigation and primary actions only. Errors use `danger`, which is brighter and more orange, so the two are never confused.
- Text on amber is always navy (`accent-fg`), never white.
- Do not introduce new colours. Ask first, then add a token.
- Never write hex values in components. Use token classes such as `bg-primary` and `text-fg`.

## 3. Contrast check

Ratios calculated from the tokens above. AA requires 4.5:1 for normal text and 3:1 for large text and UI components.

| Pair (text on background) | Light | Dark |
|---|---|---|
| primary-fg on primary | 10.7:1 | 6.2:1 |
| secondary-fg on secondary | 15.4:1 | 8.8:1 |
| accent-fg on accent | 9.4:1 | 9.4:1 |
| success-fg on success | 5.2:1 | 8.2:1 |
| warning-fg on warning | 4.9:1 | 9.4:1 |
| danger-fg on danger | 6.5:1 | 7.5:1 |
| fg on bg | 14.5:1 | 15.4:1 |
| fg on surface | 15.6:1 | 13.1:1 |
| muted-fg on surface | 6.3:1 | 6.3:1 |
| primary on surface | 10.7:1 | 5.3:1 |
| secondary on surface | 15.4:1 | 7.4:1 |

All text pairs meet 4.5:1. Dark-mode maroon (`#E07A7A`) is a lighter tint chosen for legibility on navy.

## 4. Typography

| Role | Font | Weight | Size and line height |
|---|---|---|---|
| Page title (h1) | Poppins | 600 | 28 / 36 px |
| Section title (h2) | Poppins | 600 | 22 / 30 px |
| Card title (h3) | Poppins | 600 | 18 / 26 px |
| Body | Inter | 400 | 15 / 24 px |
| Body strong | Inter | 600 | 15 / 24 px |
| Small and table text | Inter | 400 | 13 / 20 px |
| Caption | Inter | 500 | 12 / 16 px |
| Marks and numbers | Inter, tabular figures | 600 | as needed |

- Load fonts with `next/font` and expose them as `--font-heading` and `--font-body`.
- Use `font-variant-numeric: tabular-nums` (class `tabular-nums`) for marks, dates and counts so columns align.
- Sentence case everywhere. No all-caps labels.
- Keep line length under 75 characters for reading text such as instructions and reasons.

## 5. Spacing, radius and elevation

| Item | Value |
|---|---|
| Spacing scale | 4, 8, 12, 16, 24, 32, 48 px (Tailwind 1, 2, 3, 4, 6, 8, 12) |
| Page padding | 16 px mobile, 24 px tablet, 32 px desktop |
| Content max width | 1200 px (tables), 720 px (forms and reading pages) |
| Card padding | 20 px |
| Radius | 8 px for cards, inputs and buttons; 999 px for badges |
| Borders | 1 px `border` colour. Prefer borders over shadows. |
| Shadow | One level only: `0 1px 2px rgba(16,37,64,0.08)` on cards that float, such as menus and dialogs |

## 6. Layout

**App shell**
```
+--------------------------------------------------------------+
| Top bar (primary bg): logo, product name, user menu           |
+----------+---------------------------------------------------+
| Sidebar  |  Page header: title, status badge, primary action |
| (navy)   |  ---------------------------------------------    |
| nav items|  Content                                          |
|          |                                                   |
+----------+---------------------------------------------------+
```

- Top bar: maroon background, white text, 56 px high.
- Sidebar: navy background, 240 px wide on desktop, collapses to a menu button below 1024 px.
- Faculty and admin screens use the sidebar. Student screens use the top bar only, with subject tabs.
- Page header always shows the page title on the left and the single primary action on the right.

## 7. Status badges

| Status | Label | Tone |
|---|---|---|
| Draft | Draft | accent (amber) |
| Saved | Saved | secondary (navy) |
| Published | Published | success |
| Closed | Closed | neutral |
| Evaluating | Evaluating | warning |
| Evaluated | Ready to review | secondary |
| Marks released | Marks released | success |
| Late submission | Late | danger |
| Due within 24 hours | Due soon | accent |
| Flagged | Needs a look | warning |
| Evaluation failed | Evaluation failed | danger |

The single source of truth is `lib/status.ts`. This list replaces the earlier lifecycle colour suggestions.

## 8. Icons

Use `lucide-react`, 16 px in text and 20 px in buttons. Icons accompany text. Icon-only buttons need an `aria-label` and a tooltip.

## 9. Motion

- Transitions 150 ms ease-out for hover and open states.
- No decorative animation. Loading states use skeletons, not spinners, for page content.
- Respect `prefers-reduced-motion` (already in `globals.css`).

## 10. Dark mode

- Class strategy: `.dark` on `<html>`. Default follows the system setting. A toggle in the user menu saves the choice in `localStorage`.
- Both palettes are defined in `globals.css`. Never style by mode inside components; the tokens switch automatically.

## 11. Voice and copy

- Plain verbs. Buttons say exactly what happens: "Save draft", "Publish", "Release marks", "Submit assignment".
- Keep the same word for the same action through the whole flow ("Publish" produces "Published").
- Errors say what went wrong and what to do next, without apologising.
- Students never see the words AI, model or confidence unless the assignment has `show_ai_label` on.
