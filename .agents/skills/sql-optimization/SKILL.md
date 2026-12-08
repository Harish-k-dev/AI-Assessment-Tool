---
name: sql-optimization
description: Schema index, constraint, and N+1 query auditor for /backend/schema.sql and /backend/schema_additions.sql.
---

# SQL Optimization

Audit database schemas, migrations, and backend queries for correctness, indexing, constraints, and N+1 performance issues.

## Governed Project Files
- `/backend/schema.sql`
- `/backend/schema_additions.sql`
- `/docs/03_Data_Model.md`
- `/backend/app/`

## Audit Checklist
1. **Constraints & Integrity**: Verify primary keys, foreign keys (`ON DELETE` behavior), `NOT NULL`, `UNIQUE`, and `CHECK` constraints match `/docs/03_Data_Model.md`.
2. **Indexing**: Ensure foreign keys, frequent `WHERE`/`ORDER BY` columns, and composite lookup patterns have appropriate indexes.
3. **N+1 Prevention**: Replace per-row loops with batched queries, `JOIN`s, or eager loading in `/backend/app/`.
4. **Schema Sync**: Keep `/backend/schema.sql` and `/backend/schema_additions.sql` consistent with any model or query changes.
