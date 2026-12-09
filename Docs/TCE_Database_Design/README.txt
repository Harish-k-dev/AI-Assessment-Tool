TCE Assignment Evaluation Platform: Database Design pack

Database_Design.pdf        The full design: ER diagrams, relationships, data dictionary, indexes, decisions, verified queries
Database_Design.md         Same content as Markdown
ER_Diagram_Overview.*      One-page overview of tables and relationships (PNG and SVG)
ER_Diagram_Detailed.*      Every table and column (PNG and SVG, full resolution)
er_diagram.mmd             Mermaid erDiagram source (renders on GitHub and many Markdown tools)
schema.dbml                DBML source (paste into dbdiagram.io to edit and export)
schema.sql                 Create the enumerations and tables
schema_additions.sql       Run after schema.sql: extra columns and tables, composite keys, indexes, range checks
queries_verified.sql       Five key queries, run against test data

Create the database:
  psql "$DATABASE_URL" -f schema.sql -f schema_additions.sql

Checked: schema.sql and schema_additions.sql load on PostgreSQL 16; constraints, indexes and queries were tested with sample data.
Not checked: the Mermaid and DBML files were generated from the schema but not opened in their viewers.
