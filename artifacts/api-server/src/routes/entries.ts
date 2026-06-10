import { Router, type IRouter } from "express";
import { and, eq, sql } from "drizzle-orm";
import { db, childrenTable, tasksTable, entriesTable } from "@workspace/db";
import {
  CreateEntryBody,
  UpdateEntryParams,
  UpdateEntryBody,
  DeleteEntryParams,
  ListEntriesResponse,
  UpdateEntryResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/entries", async (req, res): Promise<void> => {
  const userId = req.session.userId!;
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
    .innerJoin(childrenTable, and(
      eq(entriesTable.childId, childrenTable.id),
      eq(childrenTable.userId, userId),
    ))
    .innerJoin(tasksTable, eq(entriesTable.taskId, tasksTable.id))
    .orderBy(sql`${entriesTable.createdAt} desc`);
  res.json(ListEntriesResponse.parse(rows));
});

router.post("/entries", async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const parsed = CreateEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [child] = await db
    .select()
    .from(childrenTable)
    .where(and(eq(childrenTable.id, parsed.data.childId), eq(childrenTable.userId, userId)));
  if (!child) {
    res.status(404).json({ error: "Child not found" });
    return;
  }

  const [task] = await db
    .select()
    .from(tasksTable)
    .where(and(eq(tasksTable.id, parsed.data.taskId), eq(tasksTable.userId, userId)));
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

router.patch("/entries/:id", async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const params = UpdateEntryParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateEntryBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};

  if (parsed.data.taskId !== undefined) {
    const [task] = await db
      .select()
      .from(tasksTable)
      .where(and(eq(tasksTable.id, parsed.data.taskId), eq(tasksTable.userId, userId)));
    if (!task) {
      res.status(404).json({ error: "Task not found" });
      return;
    }
    updateData.taskId = task.id;
    updateData.minutes = task.minutes;
  }

  if ("note" in parsed.data) {
    updateData.note = parsed.data.note;
  }

  if (Object.keys(updateData).length === 0) {
    res.status(400).json({ error: "No fields to update" });
    return;
  }

  const [updated] = await db
    .update(entriesTable)
    .set(updateData)
    .where(eq(entriesTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Entry not found" });
    return;
  }

  const [row] = await db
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
    .where(eq(entriesTable.id, updated.id));

  res.json(UpdateEntryResponse.parse(row));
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
