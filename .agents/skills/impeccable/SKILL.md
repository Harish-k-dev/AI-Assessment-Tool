---
name: impeccable
description: Post-build UI slop detector and section-by-section visual refinement for frontend components and pages.
---

# Impeccable — Post-Build UI Refinement

Audit built UI components and pages to eliminate generic "AI slop", visual inconsistencies, and rough edges.

## Governed Project Files
- `/frontend/tokens.json`
- `/frontend/tailwind.config.ts`
- `/frontend/globals.css`
- `/docs/01_Design_System.md`
- `/docs/05_Screen_Specifications.md`

## Audit Pass (Section-by-Section)
1. **Token Discipline**: Replace any hardcoded hex colors, arbitrary spacing, or off-scale font sizes with `/frontend/tokens.json` and `/frontend/tailwind.config.ts` utilities.
2. **Alignment & Rhythm**: Check vertical rhythm, card padding consistency, and table/form alignment.
3. **Micro-interactions**: Verify hover, focus-visible, disabled, and loading states feel crisp and intentional.
4. **Copy & Clarity**: Remove redundant labels, placeholder text, or cluttered badges.
