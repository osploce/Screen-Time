import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { sql } from "drizzle-orm";

const router = Router();

router.get("/auth/me", (req, res) => {
  res.set("Cache-Control", "no-store");
  if (req.session.userId) {
    res.json({ loggedIn: true, username: req.session.username });
  } else {
    res.json({ loggedIn: false });
  }
});

router.post("/auth/login", async (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username || !password) {
    res.status(400).json({ error: "Username and password required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.username, username)).limit(1);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    res.status(401).json({ error: "Invalid username or password" });
    return;
  }

  req.session.userId = user.id;
  req.session.username = user.username;
  res.json({ loggedIn: true, username: user.username });
});

router.post("/auth/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ loggedIn: false });
  });
});

router.post("/auth/register", async (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username || !password) {
    res.status(400).json({ error: "Username and password required" });
    return;
  }

  const existing = await db.select().from(usersTable).where(eq(usersTable.username, username)).limit(1);
  if (existing.length > 0) {
    res.status(409).json({ error: "Username already taken" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [user] = await db.insert(usersTable).values({ username, passwordHash }).returning();
  req.session.userId = user.id;
  req.session.username = user.username;
  res.status(201).json({ loggedIn: true, username: user.username });
});

// TEMPORARY CLEANUP ENDPOINT — remove after use
router.post("/auth/admin-cleanup", async (req, res) => {
  const { secret } = req.body as { secret?: string };
  if (secret !== "scrub_2026_tmp") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  await db.execute(sql`DELETE FROM entries`);
  await db.execute(sql`DELETE FROM children`);
  await db.execute(sql`DELETE FROM users`);
  await db.execute(sql`DELETE FROM session`);
  await db.execute(sql`ALTER SEQUENCE children_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE users_id_seq RESTART WITH 1`);
  await db.execute(sql`ALTER SEQUENCE entries_id_seq RESTART WITH 1`);
  res.json({ ok: true, message: "All data wiped" });
});

export default router;
