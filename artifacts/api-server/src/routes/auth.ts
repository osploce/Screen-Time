import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, tasksTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

const DEFAULT_TASKS: Array<{ name: string; minutes: number; category: string; icon: string; taskGroup: string }> = [
  // Nagrade — Škola (8)
  { name: "Domaća zadaća", minutes: 30, category: "reward", icon: "📚", taskGroup: "Škola" },
  { name: "Čitanje knjige", minutes: 20, category: "reward", icon: "📖", taskGroup: "Škola" },
  { name: "Učenje za test", minutes: 40, category: "reward", icon: "🎓", taskGroup: "Škola" },
  { name: "Lektira", minutes: 25, category: "reward", icon: "📗", taskGroup: "Škola" },
  { name: "Pisanje", minutes: 20, category: "reward", icon: "✏️", taskGroup: "Škola" },
  { name: "Projekt", minutes: 20, category: "reward", icon: "📐", taskGroup: "Škola" },
  { name: "Sviranje instrumenta", minutes: 20, category: "reward", icon: "🎵", taskGroup: "Škola" },
  { name: "Ponavljanje", minutes: 20, category: "reward", icon: "🔄", taskGroup: "Škola" },
  // Nagrade — Higijena (4)
  { name: "Umij se i operi zube", minutes: 10, category: "reward", icon: "💧", taskGroup: "Higijena" },
  { name: "Namjesti krevet", minutes: 10, category: "reward", icon: "🛏️", taskGroup: "Higijena" },
  { name: "Obuci se sam/a", minutes: 5, category: "reward", icon: "👕", taskGroup: "Higijena" },
  { name: "Tuš ili kupanje", minutes: 15, category: "reward", icon: "🚿", taskGroup: "Higijena" },
  // Nagrade — Kuća (9)
  { name: "Uredi sobu", minutes: 20, category: "reward", icon: "🧹", taskGroup: "Kuća" },
  { name: "Složi vlastitu odjeću", minutes: 10, category: "reward", icon: "👗", taskGroup: "Kuća" },
  { name: "Pomoć kod kuhanja", minutes: 15, category: "reward", icon: "🍽️", taskGroup: "Kuća" },
  { name: "Pospremiti suđe", minutes: 10, category: "reward", icon: "🍴", taskGroup: "Kuća" },
  { name: "Iznijeti smeće", minutes: 5, category: "reward", icon: "🗑️", taskGroup: "Kuća" },
  { name: "Usisavanje", minutes: 15, category: "reward", icon: "🧹", taskGroup: "Kuća" },
  { name: "Zaliti cvijeće", minutes: 5, category: "reward", icon: "🌱", taskGroup: "Kuća" },
  { name: "Hraniti kućnog ljubimca", minutes: 10, category: "reward", icon: "🐾", taskGroup: "Kuća" },
  { name: "Pomoć s namirnicama", minutes: 15, category: "reward", icon: "🛒", taskGroup: "Kuća" },
  // Nagrade — Sport (6)
  { name: "Sport ili igra vani", minutes: 30, category: "reward", icon: "🏃", taskGroup: "Sport" },
  { name: "Trening", minutes: 30, category: "reward", icon: "🏋️", taskGroup: "Sport" },
  { name: "Vožnja bicikla", minutes: 25, category: "reward", icon: "🚲", taskGroup: "Sport" },
  { name: "Plivanje", minutes: 30, category: "reward", icon: "🏊", taskGroup: "Sport" },
  { name: "Trčanje", minutes: 20, category: "reward", icon: "🏅", taskGroup: "Sport" },
  { name: "Šetnja", minutes: 15, category: "reward", icon: "🚶", taskGroup: "Sport" },
  // Nagrade — Ponašanje (5)
  { name: "Briga o mlađem bratu/sestri", minutes: 20, category: "reward", icon: "👶", taskGroup: "Ponašanje" },
  { name: "Lijepo ponašanje za stolom", minutes: 10, category: "reward", icon: "😊", taskGroup: "Ponašanje" },
  { name: "Rano ustajanje bez buđenja", minutes: 10, category: "reward", icon: "⏰", taskGroup: "Ponašanje" },
  { name: "Odlazak na spavanje na vrijeme", minutes: 10, category: "reward", icon: "🌙", taskGroup: "Ponašanje" },
  { name: "Dan bez svađe", minutes: 30, category: "reward", icon: "🤝", taskGroup: "Ponašanje" },
  // Kazne — Ekran (4)
  { name: "Previše ekrana", minutes: -30, category: "penalty", icon: "📱", taskGroup: "Ekran" },
  { name: "Gledanje bez dozvole", minutes: -20, category: "penalty", icon: "👀", taskGroup: "Ekran" },
  { name: "Igranje igrica bez dozvole", minutes: -25, category: "penalty", icon: "🎮", taskGroup: "Ekran" },
  { name: "Mobitel za stolom", minutes: -15, category: "penalty", icon: "📵", taskGroup: "Ekran" },
  // Kazne — Odgovornosti (6)
  { name: "Nenapisana domaća zadaća", minutes: -20, category: "penalty", icon: "📋", taskGroup: "Odgovornosti" },
  { name: "Neuredna soba", minutes: -15, category: "penalty", icon: "🗂️", taskGroup: "Odgovornosti" },
  { name: "Nezdravo jelo/piće", minutes: -10, category: "penalty", icon: "🍔", taskGroup: "Odgovornosti" },
  { name: "Loša ocjena", minutes: -30, category: "penalty", icon: "📉", taskGroup: "Odgovornosti" },
  { name: "Kasno lijeganje", minutes: -10, category: "penalty", icon: "🕐", taskGroup: "Odgovornosti" },
  { name: "Kasno ustajanje", minutes: -15, category: "penalty", icon: "😴", taskGroup: "Odgovornosti" },
  // Kazne — Ponašanje (6)
  { name: "Loše ponašanje", minutes: -15, category: "penalty", icon: "😤", taskGroup: "Ponašanje" },
  { name: "Neposlušnost", minutes: -20, category: "penalty", icon: "🚫", taskGroup: "Ponašanje" },
  { name: "Svađa s bratom/sestrom", minutes: -10, category: "penalty", icon: "👊", taskGroup: "Ponašanje" },
  { name: "Laganje", minutes: -25, category: "penalty", icon: "🤥", taskGroup: "Ponašanje" },
  { name: "Vikanje", minutes: -10, category: "penalty", icon: "📢", taskGroup: "Ponašanje" },
  { name: "Grubost prema drugima", minutes: -20, category: "penalty", icon: "💢", taskGroup: "Ponašanje" },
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
