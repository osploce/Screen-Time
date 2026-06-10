---
name: taskGroup feature
description: Tasks have an optional taskGroup field for categorized display in dashboard and tasks page
---

Tasks are grouped by `taskGroup` (snake_case: `task_group` in DB) in both the Dashboard active-child view and the Tasks & Rules page.

**Reward groups (in order):** Škola, Higijena, Kuća, Sport, Ponašanje

**Penalty groups (in order):** Ekran, Odgovornosti, Ponašanje

Tasks without a `taskGroup` fall into "Ostalo" at the end of the list.

**Why:** Users requested categorized display; the DEFAULT_TASKS seed (auth.ts) sets taskGroup for all 48 default tasks on registration.

**How to apply:** When adding new tasks to DEFAULT_TASKS, always include a `taskGroup` string. When writing new display components, use `REWARD_GROUPS`/`PENALTY_GROUPS` constants (defined in both dashboard.tsx and tasks.tsx) to iterate groups in the correct order.
