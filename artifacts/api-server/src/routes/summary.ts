import { Router, type IRouter } from "express";
import { and, eq, sql } from "drizzle-orm";
import { db, childrenTable, tasksTable, entriesTable } from "@workspace/db";
import { GetSummaryResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/summary", async (req, res): Promise<void> => {
  const userId = req.session.userId!;

  const [children, tasks, recentRows] = await Promise.all([
    db.select().from(childrenTable).where(eq(childrenTable.userId, userId)),
    db.select().from(tasksTable).where(eq(tasksTable.userId, userId)),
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
      .innerJoin(childrenTable, and(
        eq(entriesTable.childId, childrenTable.id),
        eq(childrenTable.userId, userId),
      ))
      .innerJoin(tasksTable, eq(entriesTable.taskId, tasksTable.id))
      .orderBy(sql`${entriesTable.createdAt} desc`)
      .limit(20),
  ]);

  const childIds = children.map(c => c.id);
  const allEntries = childIds.length > 0
    ? await db.select().from(entriesTable).where(
        sql`${entriesTable.childId} = ANY(${sql.raw(`ARRAY[${childIds.join(",")}]::int[]`)})`,
      )
    : [];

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
