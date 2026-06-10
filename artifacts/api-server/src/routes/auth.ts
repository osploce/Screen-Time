import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, tasksTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const DEFAULT_TASKS: Array<{ name: string; minutes: number; category: string; icon: string }> = [
  // Nagrade (32)
  { name: "Domaća zadaća", minutes: 30, category: "reward", icon: "📚" },
  { name: "Čitanje knjige", minutes: 20, category: "reward", icon: "📖" },
  { name: "Učenje za test", minutes: 40, category: "reward", icon: "🎓" },
  { name: "Vježbanje matematike", minutes: 25, category: "reward", icon: "➗" },
  { name: "Pisanje", minutes: 20, category: "reward", icon: "✏️" },
  { name: "Engleski jezik", minutes: 20, category: "reward", icon: "🌍" },
  { name: "Sviranje instrumenta", minutes: 20, category: "reward", icon: "🎵" },
  { name: "Crtanje ili slikanje", minutes: 15, category: "reward", icon: "🎨" },
  { name: "Umij se i operi zube", minutes: 10, category: "reward", icon: "💧" },
  { name: "Namjesti krevet", minutes: 10, category: "reward", icon: "🛏️" },
  { name: "Obuci se sam/a", minutes: 5, category: "reward", icon: "👕" },
  { name: "Tuš ili kupanje", minutes: 15, category: "reward", icon: "🚿" },
  { name: "Uredi sobu", minutes: 20, category: "reward", icon: "🧹" },
  { name: "Složi vlastitu odjeću", minutes: 10, category: "reward", icon: "👗" },
  { name: "Pomoć kod kuhanja", minutes: 15, category: "reward", icon: "🍽️" },
  { name: "Poslagati suđe u perilicu", minutes: 10, category: "reward", icon: "🍴" },
  { name: "Iznijeti smeće", minutes: 5, category: "reward", icon: "🗑️" },
  { name: "Usisati", minutes: 20, category: "reward", icon: "🏠" },
  { name: "Zaliti cvijeće", minutes: 5, category: "reward", icon: "🌱" },
  { name: "Hraniti kućnog ljubimca", minutes: 10, category: "reward", icon: "🐾" },
  { name: "Pomoć s namirnicama", minutes: 15, category: "reward", icon: "🛒" },
  { name: "Oprati prozore", minutes: 15, category: "reward", icon: "🪟" },
  { name: "Sport ili igra vani", minutes: 30, category: "reward", icon: "🏃" },
  { name: "Vožnja bicikla", minutes: 25, category: "reward", icon: "🚲" },
  { name: "Plivanje", minutes: 30, category: "reward", icon: "🏊" },
  { name: "Trčanje", minutes: 20, category: "reward", icon: "🏅" },
  { name: "Šetnja", minutes: 15, category: "reward", icon: "🚶" },
  { name: "Briga o mlađem bratu/sestri", minutes: 20, category: "reward", icon: "👶" },
  { name: "Lijepo ponašanje za stolom", minutes: 10, category: "reward", icon: "😊" },
  { name: "Rano ustajanje bez buđenja", minutes: 10, category: "reward", icon: "⏰" },
  { name: "Odlazak na spavanje na vrijeme", minutes: 10, category: "reward", icon: "🌙" },
  { name: "Dan bez svađe", minutes: 30, category: "reward", icon: "🤝" },
  // Kazne (16)
  { name: "Previše ekrana", minutes: -30, category: "penalty", icon: "📱" },
  { name: "Gledanje bez dozvole", minutes: -20, category: "penalty", icon: "👀" },
  { name: "Igranje igrica bez dozvole", minutes: -25, category: "penalty", icon: "🎮" },
  { name: "Mobitel za stolom", minutes: -15, category: "penalty", icon: "📵" },
  { name: "Loše ponašanje", minutes: -15, category: "penalty", icon: "😤" },
  { name: "Neposlušnost", minutes: -20, category: "penalty", icon: "🚫" },
  { name: "Svađa s bratom/sestrom", minutes: -10, category: "penalty", icon: "👊" },
  { name: "Laganje", minutes: -25, category: "penalty", icon: "🤥" },
  { name: "Vikanje", minutes: -10, category: "penalty", icon: "📢" },
  { name: "Grubost prema drugima", minutes: -20, category: "penalty", icon: "💢" },
  { name: "Kasno lijeganje", minutes: -10, category: "penalty", icon: "🕐" },
  { name: "Zaboravilo domaću zadaću", minutes: -20, category: "penalty", icon: "📋" },
  { name: "Neuredna soba", minutes: -15, category: "penalty", icon: "🗂️" },
  { name: "Nije jelo zdravo", minutes: -10, category: "penalty", icon: "🥦" },
  { name: "Loša ocjena bez truda", minutes: -30, category: "penalty", icon: "📉" },
  { name: "Kasno ustajanje", minutes: -15, category: "penalty", icon: "😴" },
];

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

  await db.insert(tasksTable).values(
    DEFAULT_TASKS.map(t => ({ ...t, userId: user.id })),
  );

  req.session.userId = user.id;
  req.session.username = user.username;
  res.status(201).json({ loggedIn: true, username: user.username });
});

export default router;
