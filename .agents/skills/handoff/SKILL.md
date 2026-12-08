---
name: handoff
description: Session state summarizer preserving architectural decisions, schema updates, and remaining task plan steps across chats.
---

# Handoff — Session State Summarizer

Create a concise, actionable handoff summary when ending a session or switching contexts so the next session can resume without losing state.

## Governed Project Files
- `/docs/08_Backend_Task_Plan.md`
- `/docs/08_Frontend_Task_Plan.md`
- `/backend/schema.sql`
- `/backend/schema_additions.sql`

## Handoff Format
1. **Completed Work**: List files created/modified and verified behaviors (including test results).
2. **Architectural & Schema Decisions**: Record any non-obvious design choices, API contract updates, or schema changes.
3. **Remaining Tasks**: Reference the exact next items from `/docs/08_Backend_Task_Plan.md` or `/docs/08_Frontend_Task_Plan.md`.
4. **Open Blockers / Questions**: Note any unresolved edge cases or environment prerequisites.
