import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, childrenTable, tasksTable, entriesTable } from "@workspace/db";
import {
  CreateEntryBody,
  DeleteEntryParams,
  ListEntriesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/entries", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: entriesTable.id,
      childId: entriesTable.childId,
      childName: childrenTable.name,
      taskId: entriesTable.taskId,
      taskName: tasksTable.name,
      minutes: entriesTable.minutes,
      note: entriesTable.note,
      createdAt: entriesTable.createdAt,
    })
    .from(entriesTable)
    .innerJoin(childrenTable, eq(entriesTable.childId, childrenTable.id))
    .innerJoin(tasksTable, eq(entriesTable.taskId, tasksTable.id))
    .orderBy(sql`${entriesTable.createdAt} desc`);
  res.json(ListEntriesResponse.parse(rows));
});

router.post("/entries", async (req, res): Promise<void> => {
  const parsed = CreateEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [child] = await db.select().from(childrenTable).where(eq(childrenTable.id, parsed.data.childId));
  if (!child) {
    res.status(404).json({ error: "Child not found" });
    return;
  }

  const [task] = await db.select().from(tasksTable).where(eq(tasksTable.id, parsed.data.taskId));
  if (!task) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  const [entry] = await db
    .insert(entriesTable)
    .values({
      childId: parsed.data.childId,
      taskId: parsed.data.taskId,
      minutes: task.minutes,
      note: parsed.data.note ?? null,
    })
    .returning();

  res.status(201).json({
    id: entry.id,
    childId: entry.childId,
    childName: child.name,
    taskId: entry.taskId,
    taskName: task.name,
    minutes: entry.minutes,
    note: entry.note ?? null,
    createdAt: entry.createdAt,
  });
});

router.delete("/entries/:id", async (req, res): Promise<void> => {
  const params = DeleteEntryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [entry] = await db.delete(entriesTable).where(eq(entriesTable.id, params.data.id)).returning();
  if (!entry) {
    res.status(404).json({ error: "Entry not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
