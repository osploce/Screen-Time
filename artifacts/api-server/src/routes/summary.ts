import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, childrenTable, tasksTable, entriesTable } from "@workspace/db";
import { GetSummaryResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/summary", async (_req, res): Promise<void> => {
  const [children, tasks, recentRows] = await Promise.all([
    db.select().from(childrenTable),
    db.select().from(tasksTable),
    db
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
      .orderBy(sql`${entriesTable.createdAt} desc`)
      .limit(20),
  ]);

  const allEntries = await db.select().from(entriesTable);

  const childrenBalances = children.map((child) => {
    const childEntries = allEntries.filter((e) => e.childId === child.id);
    const totalMinutes = childEntries.reduce((sum, e) => sum + e.minutes, 0);
    const earnedMinutes = childEntries.filter(e => e.minutes > 0).reduce((sum, e) => sum + e.minutes, 0);
    const lostMinutes = Math.abs(childEntries.filter(e => e.minutes < 0).reduce((sum, e) => sum + e.minutes, 0));
    return {
      childId: child.id,
      totalMinutes,
      earnedMinutes,
      lostMinutes,
      entryCount: childEntries.length,
    };
  });

  res.json(GetSummaryResponse.parse({
    totalChildren: children.length,
    totalTasks: tasks.length,
    recentEntries: recentRows,
    childrenBalances,
  }));
});

export default router;
