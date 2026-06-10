---
name: Session table setup
description: PostgreSQL session table must be created manually — connect-pg-simple cannot auto-create it in an esbuild bundle
---

The `session` table used by `connect-pg-simple` must be created with this SQL after every DB reset or fresh environment:

```sql
CREATE TABLE IF NOT EXISTS "session" (
  "sid" varchar NOT NULL COLLATE "default",
  "sess" json NOT NULL,
  "expire" timestamp(6) NOT NULL,
  CONSTRAINT "session_pkey" PRIMARY KEY ("sid") NOT DEFERRABLE INITIALLY IMMEDIATE
);
CREATE INDEX IF NOT EXISTS "IDX_session_expire" ON "session" ("expire");
```

**Why:** `createTableIfMissing: true` in connect-pg-simple reads a `table.sql` file at runtime which doesn't exist in the esbuild CJS bundle. The app crashes with "relation session does not exist" on every request if the table is absent.

**How to apply:** Run the SQL via `executeSql` in the code_execution notebook, or via `psql $DATABASE_URL`. Set `createTableIfMissing: false` in `app.ts` (already done).
