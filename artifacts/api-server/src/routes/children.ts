import { Router, type IRouter } from "express";
import { and, eq, sql } from "drizzle-orm";
import { db, childrenTable, entriesTable } from "@workspace/db";
import {
  CreateChildBody,
  GetChildParams,
  GetChildResponse,
  UpdateChildParams,
  UpdateChildBody,
  UpdateChildResponse,
  DeleteChildParams,
  ListChildrenResponse,
  GetChildBalanceParams,
  GetChildBalanceResponse,
  ListChildEntriesParams,
  ListChildEntriesResponse,
} from "@workspace/api-zod";
import { tasksTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/children", async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const children = await db
    .select()
    .from(childrenTable)
    .where(eq(childrenTable.userId, userId))
    .orderBy(childrenTable.createdAt);
  res.json(ListChildrenResponse.parse(children));
});

router.post("/children", async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const parsed = CreateChildBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [child] = await db.insert(childrenTable).values({ ...parsed.data, userId }).returning();
  res.status(201).json(GetChildResponse.parse(child));
});

router.get("/children/:id", async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const params = GetChildParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [child] = await db
    .select()
    .from(childrenTable)
    .where(and(eq(childrenTable.id, params.data.id), eq(childrenTable.userId, userId)));
  if (!child) {
    res.status(404).json({ error: "Child not found" });
    return;
  }
  res.json(GetChildResponse.parse(child));
});

router.patch("/children/:id", async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const params = UpdateChildParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateChildBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [child] = await db
    .update(childrenTable)
    .set(parsed.data)
    .where(and(eq(childrenTable.id, params.data.id), eq(childrenTable.userId, userId)))
    .returning();
  if (!child) {
    res.status(404).json({ error: "Child not found" });
    return;
  }
  res.json(UpdateChildResponse.parse(child));
});

router.delete("/children/:id", async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const params = DeleteChildParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [child] = await db
    .delete(childrenTable)
    .where(and(eq(childrenTable.id, params.data.id), eq(childrenTable.userId, userId)))
    .returning();
  if (!child) {
    res.status(404).json({ error: "Child not found" });
    return;
  }
  res.sendStatus(204);
});

router.get("/children/:id/balance", async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const params = GetChildBalanceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const childId = params.data.id;
  const [child] = await db
    .select()
    .from(childrenTable)
    .where(and(eq(childrenTable.id, childId), eq(childrenTable.userId, userId)));
  if (!child) {
    res.status(404).json({ error: "Child not found" });
    return;
  }
  const entries = await db.select().from(entriesTable).where(eq(entriesTable.childId, childId));
  const totalMinutes = entries.reduce((sum, e) => sum + e.minutes, 0);
  const earnedMinutes = entries.filter(e => e.minutes > 0).reduce((sum, e) => sum + e.minutes, 0);
  const lostMinutes = Math.abs(entries.filter(e => e.minutes < 0).reduce((sum, e) => sum + e.minutes, 0));
  res.json(GetChildBalanceResponse.parse({
    childId,
    totalMinutes,
    earnedMinutes,
    lostMinutes,
    entryCount: entries.length,
  }));
});

router.get("/children/:id/entries", async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const params = ListChildEntriesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const childId = params.data.id;
  const [child] = await db
    .select()
    .from(childrenTable)
    .where(and(eq(childrenTable.id, childId), eq(childrenTable.userId, userId)));
  if (!child) {
    res.status(404).json({ error: "Child not found" });
    return;
  }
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
    .where(eq(entriesTable.childId, childId))
    .orderBy(sql`${entriesTable.createdAt} desc`);
  res.json(ListChildEntriesResponse.parse(rows));
});

export default router;
