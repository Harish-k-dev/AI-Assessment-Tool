---
name: uiux-designer
description: UX hierarchy, spacing, typography, and WCAG compliance aligned with /docs/05_Screen_Specifications.md and /docs/07_Accessibility_Responsive_and_QA.md.
---

# UI/UX Designer

Ensure every screen and component meets the TCE AI Assessment Tool's visual hierarchy, responsive layout, and accessibility standards.

## Governed Project Files
- `/docs/05_Screen_Specifications.md`
- `/docs/07_Accessibility_Responsive_and_QA.md`
- `/docs/01_Design_System.md`
- `/frontend/tokens.json`

## Checklist
1. **Hierarchy & Spacing**: Follow the layout grids, spacing scale, and typography tokens in `/docs/01_Design_System.md` and `/frontend/tokens.json`.
2. **Screen Fidelity**: Verify all states (empty, loading, error, populated) against `/docs/05_Screen_Specifications.md`.
3. **WCAG Compliance**: Enforce keyboard navigation, focus rings, ARIA labels, and contrast ratios per `/docs/07_Accessibility_Responsive_and_QA.md`.
4. **Responsiveness**: Test mobile, tablet, and desktop breakpoints without horizontal overflow or clipped controls.
