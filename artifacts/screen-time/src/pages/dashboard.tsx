import { useState, useMemo } from "react";
import {
  useListChildren,
  useListTasks,
  useCreateEntry,
  useUpdateEntry,
  useDeleteEntry,
  useGetSummary,
  useCreateChild,
  useUpdateChild,
  useDeleteChild,
  getListChildrenQueryKey,
  getListChildEntriesQueryKey,
  getGetChildBalanceQueryKey,
  getGetSummaryQueryKey,
  getListEntriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus, Minus, Search, CheckCircle, History, Pencil, Trash2, UserPlus, User, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { AvatarPicker, AvatarDisplay } from "@/components/avatar-picker";
import { ConfirmDialog } from "@/components/confirm-dialog";

const COOLDOWN_MS = 10 * 60 * 1000;

const REWARD_GROUPS = ["Škola", "Higijena", "Kuća", "Sport", "Ponašanje"] as const;
const PENALTY_GROUPS = ["Ekran", "Odgovornosti", "Ponašanje"] as const;


type Entry = {
  id: number;
  childId: number;
  childName: string;
  taskId: number;
  taskName: string;
  minutes: number;
  note?: string | null;
  createdAt: string;
};

const childSchema = z.object({
  name: z.string().min(2, "Ime mora imati najmanje 2 slova"),
  avatar: z.string().min(1, "Odaberi izgled profila"),
});

export default function Dashboard() {
  const { data: children, isLoading: childrenLoading } = useListChildren();
  const { data: tasks, isLoading: tasksLoading } = useListTasks();
  const { data: summary, isLoading: summaryLoading } = useGetSummary();
  const createEntry = useCreateEntry();
  const updateEntry = useUpdateEntry();
  const deleteEntry = useDeleteEntry();
  const createChild = useCreateChild();
  const updateChild = useUpdateChild();
  const deleteChild = useDeleteChild();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [lastEntryTime, setLastEntryTime] = useState<Record<number, number>>({});

  const [deleteTarget, setDeleteTarget] = useState<{ id: number; childId: number } | null>(null);
  const [editTarget, setEditTarget] = useState<Entry | null>(null);
  const [editTaskId, setEditTaskId] = useState<string>("");
  const [editNote, setEditNote] = useState<string>("");

  const [isChildFormOpen, setIsChildFormOpen] = useState(false);
  const [editingChildId, setEditingChildId] = useState<number | null>(null);
  const [deleteChildTarget, setDeleteChildTarget] = useState<{ id: number; name: string } | null>(null);

  const childForm = useForm<z.infer<typeof childSchema>>({
    resolver: zodResolver(childSchema),
    defaultValues: { name: "", avatar: "#FF6B35" },
  });

  const activeChild = useMemo(() => {
    if (!children) return null;
    return children.find((c) => c.id === selectedChildId) || children[0];
  }, [children, selectedChildId]);

  const activeChildBalance = useMemo(() => {
    if (!summary || !activeChild) return null;
    return summary.childrenBalances.find((b) => b.childId === activeChild.id);
  }, [summary, activeChild]);

  const recentEntries = summary?.recentEntries || [];

  const invalidateAll = (childId: number) => {
    queryClient.invalidateQueries({ queryKey: getGetSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetChildBalanceQueryKey(childId) });
    queryClient.invalidateQueries({ queryKey: getListChildEntriesQueryKey(childId) });
    queryClient.invalidateQueries({ queryKey: getListEntriesQueryKey() });
  };

  const invalidateChildren = () => {
    queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetSummaryQueryKey() });
  };

  const handleApplyTask = (taskId: number, taskName: string, minutes: number) => {
    if (!activeChild) return;

    const last = lastEntryTime[activeChild.id] ?? 0;
    const elapsed = Date.now() - last;
    if (last && elapsed < COOLDOWN_MS) {
      const remaining = Math.ceil((COOLDOWN_MS - elapsed) / 60000);
      toast({
        title: "Pričekaj malo ⏱️",
        description: `Sljedeća aktivnost za ${activeChild.name} može se dodati za ${remaining} min.`,
        variant: "destructive",
      });
      return;
    }

    createEntry.mutate(
      { data: { childId: activeChild.id, taskId } },
      {
        onSuccess: () => {
          setLastEntryTime((prev) => ({ ...prev, [activeChild.id]: Date.now() }));
          toast({
            title: minutes > 0 ? "Vrijeme dodano!" : "Vrijeme oduzeto",
            description: `${minutes > 0 ? "+" : ""}${minutes} min za ${activeChild.name} — ${taskName}`,
          });
          invalidateAll(activeChild.id);
        },
      }
    );
  };

  const handleDeleteEntryConfirm = () => {
    if (!deleteTarget) return;
    deleteEntry.mutate(
      { id: deleteTarget.id },
      {
        onSuccess: () => {
          invalidateAll(deleteTarget.childId);
          setDeleteTarget(null);
          toast({ title: "Zapis obrisan" });
        },
      }
    );
  };

  const openEdit = (entry: Entry) => {
    setEditTarget(entry);
    setEditTaskId(entry.taskId.toString());
    setEditNote(entry.note ?? "");
  };

  const handleEditSave = () => {
    if (!editTarget) return;
    updateEntry.mutate(
      {
        id: editTarget.id,
        data: {
          taskId: editTaskId ? parseInt(editTaskId) : undefined,
          note: editNote || null,
        },
      },
      {
        onSuccess: () => {
          invalidateAll(editTarget.childId);
          setEditTarget(null);
          toast({ title: "Zapis ažuriran" });
        },
      }
    );
  };

  const onChildSubmit = (values: z.infer<typeof childSchema>) => {
    if (editingChildId) {
      updateChild.mutate(
        { id: editingChildId, data: values },
        {
          onSuccess: (updated) => {
            queryClient.setQueryData(
              getListChildrenQueryKey(),
              (old: NonNullable<typeof children>) =>
                old ? old.map((c) => (c.id === editingChildId ? updated : c)) : [updated]
            );
            queryClient.invalidateQueries({ queryKey: getGetSummaryQueryKey() });
            setEditingChildId(null);
            setIsChildFormOpen(false);
            childForm.reset({ name: "", avatar: "#FF6B35" });
            toast({ title: "Profil ažuriran" });
          },
          onError: () => {
            toast({ title: "Greška pri spremanju profila", variant: "destructive" });
          },
        }
      );
    } else {
      createChild.mutate(
        { data: values },
        {
          onSuccess: (newChild) => {
            queryClient.setQueryData(
              getListChildrenQueryKey(),
              (old: NonNullable<typeof children>) => (old ? [...old, newChild] : [newChild])
            );
            queryClient.invalidateQueries({ queryKey: getGetSummaryQueryKey() });
            setSelectedChildId(newChild.id);
            setIsChildFormOpen(false);
            childForm.reset({ name: "", avatar: "#FF6B35" });
            toast({ title: "Dijete dodano" });
          },
          onError: () => {
            toast({ title: "Greška pri dodavanju djeteta", variant: "destructive" });
          },
        }
      );
    }
  };

  const openEditChild = (child: { id: number; name: string; avatar: string }) => {
    childForm.setValue("name", child.name);
    childForm.setValue("avatar", child.avatar);
    setEditingChildId(child.id);
    setIsChildFormOpen(true);
  };

  const handleDeleteChildConfirm = () => {
    if (!deleteChildTarget) return;
    deleteChild.mutate(
      { id: deleteChildTarget.id },
      {
        onSuccess: () => {
          invalidateChildren();
          queryClient.invalidateQueries({ queryKey: getListEntriesQueryKey() });
          if (selectedChildId === deleteChildTarget.id) setSelectedChildId(null);
          setDeleteChildTarget(null);
          toast({ title: "Profil obrisan" });
        },
      }
    );
  };

  const childDialog = (
    <Dialog open={isChildFormOpen} onOpenChange={(open) => {
      setIsChildFormOpen(open);
      if (!open) { setEditingChildId(null); childForm.reset({ name: "", avatar: "#FF6B35" }); }
    }}>
      <DialogContent className="sm:max-w-[500px] rounded-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display font-bold">
            {editingChildId ? "Uredi profil" : "Postavi profil djeteta"}
          </DialogTitle>
        </DialogHeader>
        <Form {...childForm}>
          <form onSubmit={childForm.handleSubmit(onChildSubmit)} className="space-y-6 mt-4">
            <FormField control={childForm.control} name="name" render={({ field }) => (
              <FormItem>
                <FormLabel className="font-bold text-base">Ime djeteta</FormLabel>
                <FormControl><Input placeholder="npr. Ema" className="h-12 text-lg rounded-xl" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={childForm.control} name="avatar" render={({ field }) => (
              <FormItem>
                <FormLabel className="font-bold text-base">Izgled profila</FormLabel>
                <FormControl><AvatarPicker value={field.value} onChange={field.onChange} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <Button type="submit" className="w-full h-12 rounded-xl font-bold text-lg" disabled={createChild.isPending || updateChild.isPending}>
              {createChild.isPending || updateChild.isPending ? "Spremanje..." : "Spremi profil"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );

  if (childrenLoading || tasksLoading || summaryLoading) {
    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex justify-between items-center">
          <Skeleton className="h-10 w-48 rounded-xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-48 rounded-3xl md:col-span-2" />
          <Skeleton className="h-48 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!children || children.length === 0) {
    return (
      <>
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div>
            <h1 className="text-4xl md:text-5xl font-display font-extrabold tracking-tight text-foreground mb-2">Nadzorna ploča</h1>
            <p className="text-muted-foreground text-lg">Dobrodošli! Postavite profil djeteta za početak.</p>
          </div>

          {/* Placeholder profile card */}
          <Card className="rounded-3xl border-2 border-dashed shadow-sm">
            <CardContent className="p-6 flex items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
                  <User className="w-8 h-8 text-muted-foreground" />
                </div>
                <div>
                  <p className="text-xl font-bold text-foreground">Profil djeteta</p>
                  <p className="text-muted-foreground text-sm">Ime nije postavljeno — klikni uredi</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="rounded-xl font-bold"
                  onClick={() => { setEditingChildId(null); childForm.reset({ name: "", avatar: "#FF6B35" }); setIsChildFormOpen(true); }}
                >
                  <Pencil className="w-4 h-4 mr-2" /> Uredi
                </Button>
                <Button variant="ghost" size="icon" className="rounded-xl text-muted-foreground/40" disabled title="Nema profila za brisanje">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* All tasks grouped */}
          <div className="space-y-6">
            <h2 className="text-2xl font-display font-bold">Tvoji zadaci i pravila</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Rewards grouped */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-secondary/20 text-secondary rounded-lg"><Plus className="w-4 h-4" /></div>
                  <h3 className="text-lg font-display font-bold">Nagrade</h3>
                </div>
                {REWARD_GROUPS.map((group) => {
                  const groupTasks = (tasks || []).filter((t) => t.minutes > 0 && t.taskGroup === group);
                  if (groupTasks.length === 0) return null;
                  return (
                    <div key={group}>
                      <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 mb-2">{group}</p>
                      <div className="space-y-2">
                        {groupTasks.map((task) => (
                          <div key={task.id} className="flex items-center justify-between p-3.5 bg-card border-2 border-transparent rounded-2xl shadow-sm">
                            <div className="flex items-center gap-3">
                              {task.icon
                                ? task.icon.startsWith("data:") || task.icon.startsWith("http")
                                  ? <img src={task.icon} alt="" className="w-7 h-7 rounded-lg object-cover" />
                                  : <span className="text-2xl leading-none">{task.icon}</span>
                                : <span className="text-2xl">✅</span>}
                              <span className="font-semibold text-foreground">{task.name}</span>
                            </div>
                            <Badge className="bg-secondary/20 text-secondary border-0 font-bold text-sm px-2.5">+{task.minutes} min</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {(tasks || []).filter((t) => t.minutes > 0 && !t.taskGroup).length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 mb-2">Ostalo</p>
                    <div className="space-y-2">
                      {(tasks || []).filter((t) => t.minutes > 0 && !t.taskGroup).map((task) => (
                        <div key={task.id} className="flex items-center justify-between p-3.5 bg-card border-2 border-transparent rounded-2xl shadow-sm">
                          <div className="flex items-center gap-3">
                            {task.icon ? <span className="text-2xl leading-none">{task.icon}</span> : <span className="text-2xl">✅</span>}
                            <span className="font-semibold text-foreground">{task.name}</span>
                          </div>
                          <Badge className="bg-secondary/20 text-secondary border-0 font-bold text-sm px-2.5">+{task.minutes} min</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Penalties grouped */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-destructive/10 text-destructive rounded-lg"><Minus className="w-4 h-4" /></div>
                  <h3 className="text-lg font-display font-bold">Kazne</h3>
                </div>
                {PENALTY_GROUPS.map((group) => {
                  const groupTasks = (tasks || []).filter((t) => t.minutes < 0 && t.taskGroup === group);
                  if (groupTasks.length === 0) return null;
                  return (
                    <div key={group}>
                      <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 mb-2">{group}</p>
                      <div className="space-y-2">
                        {groupTasks.map((task) => (
                          <div key={task.id} className="flex items-center justify-between p-3.5 bg-card border-2 border-transparent rounded-2xl shadow-sm">
                            <div className="flex items-center gap-3">
                              {task.icon
                                ? task.icon.startsWith("data:") || task.icon.startsWith("http")
                                  ? <img src={task.icon} alt="" className="w-7 h-7 rounded-lg object-cover" />
                                  : <span className="text-2xl leading-none">{task.icon}</span>
                                : <span className="text-2xl">❌</span>}
                              <span className="font-semibold text-foreground">{task.name}</span>
                            </div>
                            <Badge className="bg-destructive/20 text-destructive border-0 font-bold text-sm px-2.5">−{Math.abs(task.minutes)} min</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
                {(tasks || []).filter((t) => t.minutes < 0 && !t.taskGroup).length > 0 && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 mb-2">Ostalo</p>
                    <div className="space-y-2">
                      {(tasks || []).filter((t) => t.minutes < 0 && !t.taskGroup).map((task) => (
                        <div key={task.id} className="flex items-center justify-between p-3.5 bg-card border-2 border-transparent rounded-2xl shadow-sm">
                          <div className="flex items-center gap-3">
                            {task.icon ? <span className="text-2xl leading-none">{task.icon}</span> : <span className="text-2xl">❌</span>}
                            <span className="font-semibold text-foreground">{task.name}</span>
                          </div>
                          <Badge className="bg-destructive/20 text-destructive border-0 font-bold text-sm px-2.5">−{Math.abs(task.minutes)} min</Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>

        {childDialog}
      </>
    );
  }

  const rewards = tasks?.filter((t) => t.minutes > 0 && t.isActive) || [];
  const penalties = tasks?.filter((t) => t.minutes < 0 && t.isActive) || [];

  const cooldownRemaining = activeChild
    ? Math.max(0, Math.ceil((COOLDOWN_MS - (Date.now() - (lastEntryTime[activeChild.id] ?? 0))) / 60000))
    : 0;
  const isCoolingDown = activeChild ? !!(lastEntryTime[activeChild.id] && cooldownRemaining > 0) : false;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header & Child Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-display font-extrabold tracking-tight text-foreground mb-2">Nadzorna ploča</h1>
          <p className="text-muted-foreground text-lg">Tko danas zarađuje vrijeme?</p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0 items-center">
          {children.map((child) => (
            <div key={child.id} className="group relative flex-shrink-0">
              <button
                onClick={() => setSelectedChildId(child.id)}
                className={`flex items-center gap-3 px-5 py-3 rounded-full font-bold text-lg border-2 transition-colors duration-200 ${
                  activeChild?.id === child.id
                    ? "bg-primary text-primary-foreground border-primary shadow-md"
                    : "bg-card text-muted-foreground border-transparent hover:border-border hover:bg-muted"
                }`}
              >
                <AvatarDisplay avatar={child.avatar} name={child.name} size="sm" />
                {child.name}
              </button>
              <div className="absolute -top-2 -right-1 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                <button
                  onClick={(e) => { e.stopPropagation(); openEditChild(child); }}
                  className="p-1.5 bg-card border shadow-sm rounded-lg text-muted-foreground hover:text-primary hover:border-primary/50 transition-colors"
                >
                  <Pencil className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); setDeleteChildTarget({ id: child.id, name: child.name }); }}
                  className="p-1.5 bg-card border shadow-sm rounded-lg text-muted-foreground hover:text-destructive hover:border-destructive/50 transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
          <button
            onClick={() => { setEditingChildId(null); childForm.reset({ name: "", avatar: "#FF6B35" }); setIsChildFormOpen(true); }}
            className="flex-shrink-0 w-12 h-12 rounded-full border-2 border-dashed border-muted-foreground/30 hover:border-primary hover:bg-primary/5 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors"
            title="Dodaj dijete"
          >
            <UserPlus className="w-5 h-5" />
          </button>
        </div>
      </div>

      {activeChild && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Balance Card */}
            <Card className="bg-gradient-to-br from-primary to-accent border-0 text-primary-foreground shadow-xl overflow-hidden relative">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3" />
              <CardContent className="p-8 md:p-10 flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
                <div className="flex items-center gap-5">
                  <AvatarDisplay avatar={activeChild.avatar} name={activeChild.name} size="lg" className="ring-4 ring-white/30" />
                  <div>
                    <p className="text-primary-foreground/80 font-bold text-lg mb-1 uppercase tracking-wider">{activeChild.name}</p>
                    <h2 className="text-6xl md:text-7xl font-display font-extrabold tabular-nums tracking-tighter">
                      {activeChildBalance?.totalMinutes || 0}
                      <span className="text-3xl ml-2 font-sans opacity-80">min</span>
                    </h2>
                  </div>
                </div>
                <div className="flex gap-4 md:flex-col bg-black/10 p-4 rounded-3xl backdrop-blur-sm">
                  <div className="text-center">
                    <p className="text-sm font-bold opacity-80 mb-1">Zarada</p>
                    <p className="text-2xl font-bold">+{activeChildBalance?.earnedMinutes || 0}</p>
                  </div>
                  <div className="w-px h-full md:w-full md:h-px bg-white/20" />
                  <div className="text-center">
                    <p className="text-sm font-bold opacity-80 mb-1">Oduzeto</p>
                    <p className="text-2xl font-bold">-{activeChildBalance?.lostMinutes || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Cooldown notice */}
            {isCoolingDown && (
              <div className="flex items-center gap-3 p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-sm">
                <Clock className="w-5 h-5 text-amber-600 flex-shrink-0" />
                <span className="text-amber-700 font-semibold">
                  Sljedeća aktivnost za <span className="font-bold">{activeChild.name}</span> može se dodati za <span className="font-bold">{cooldownRemaining} min</span>.
                </span>
              </div>
            )}

            {/* Quick Apply */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-secondary/20 text-secondary rounded-lg"><Plus className="w-5 h-5" /></div>
                  <h3 className="text-xl font-display font-bold">Dodaj vrijeme</h3>
                </div>
                {rewards.length === 0 ? (
                  <Card className="border-dashed shadow-none bg-transparent">
                    <CardContent className="p-6 text-center text-muted-foreground">Nema nagrada.</CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {REWARD_GROUPS.map((group) => {
                      const groupTasks = rewards.filter((t) => t.taskGroup === group);
                      if (groupTasks.length === 0) return null;
                      return (
                        <div key={group}>
                          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 mb-2 pl-1">{group}</p>
                          <div className="grid gap-2">
                            {groupTasks.map((task) => (
                              <button
                                key={task.id}
                                disabled={createEntry.isPending || isCoolingDown}
                                onClick={() => handleApplyTask(task.id, task.name, task.minutes)}
                                className={`group flex items-center justify-between p-4 bg-card border-2 border-transparent rounded-2xl transition-all text-left shadow-sm active:scale-[0.98] ${
                                  isCoolingDown ? "opacity-50 cursor-not-allowed" : "hover:bg-secondary/10 hover:border-secondary/30"
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  {task.icon ? (
                                    task.icon.startsWith("data:") || task.icon.startsWith("http")
                                      ? <img src={task.icon} alt="" className="w-7 h-7 rounded-lg object-cover" />
                                      : <span className="text-2xl leading-none">{task.icon}</span>
                                  ) : <CheckCircle className="w-6 h-6 text-secondary" />}
                                  <span className="font-bold text-foreground group-hover:text-secondary transition-colors">{task.name}</span>
                                </div>
                                <Badge className="bg-secondary/20 text-secondary hover:bg-secondary/30 text-base px-3 py-1 font-bold">+{task.minutes}</Badge>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    {rewards.filter((t) => !t.taskGroup).length > 0 && (
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 mb-2 pl-1">Ostalo</p>
                        <div className="grid gap-2">
                          {rewards.filter((t) => !t.taskGroup).map((task) => (
                            <button
                              key={task.id}
                              disabled={createEntry.isPending || isCoolingDown}
                              onClick={() => handleApplyTask(task.id, task.name, task.minutes)}
                              className={`group flex items-center justify-between p-4 bg-card border-2 border-transparent rounded-2xl transition-all text-left shadow-sm active:scale-[0.98] ${
                                isCoolingDown ? "opacity-50 cursor-not-allowed" : "hover:bg-secondary/10 hover:border-secondary/30"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                {task.icon ? (
                                  task.icon.startsWith("data:") || task.icon.startsWith("http")
                                    ? <img src={task.icon} alt="" className="w-7 h-7 rounded-lg object-cover" />
                                    : <span className="text-2xl leading-none">{task.icon}</span>
                                ) : <CheckCircle className="w-6 h-6 text-secondary" />}
                                <span className="font-bold text-foreground group-hover:text-secondary transition-colors">{task.name}</span>
                              </div>
                              <Badge className="bg-secondary/20 text-secondary hover:bg-secondary/30 text-base px-3 py-1 font-bold">+{task.minutes}</Badge>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-destructive/10 text-destructive rounded-lg"><Minus className="w-5 h-5" /></div>
                  <h3 className="text-xl font-display font-bold">Oduzmi vrijeme</h3>
                </div>
                {penalties.length === 0 ? (
                  <Card className="border-dashed shadow-none bg-transparent">
                    <CardContent className="p-6 text-center text-muted-foreground">Nema kazni.</CardContent>
                  </Card>
                ) : (
                  <div className="space-y-4">
                    {PENALTY_GROUPS.map((group) => {
                      const groupTasks = penalties.filter((t) => t.taskGroup === group);
                      if (groupTasks.length === 0) return null;
                      return (
                        <div key={group}>
                          <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 mb-2 pl-1">{group}</p>
                          <div className="grid gap-2">
                            {groupTasks.map((task) => (
                              <button
                                key={task.id}
                                disabled={createEntry.isPending || isCoolingDown}
                                onClick={() => handleApplyTask(task.id, task.name, task.minutes)}
                                className={`group flex items-center justify-between p-4 bg-card border-2 border-transparent rounded-2xl transition-all text-left shadow-sm active:scale-[0.98] ${
                                  isCoolingDown ? "opacity-50 cursor-not-allowed" : "hover:bg-destructive/10 hover:border-destructive/30"
                                }`}
                              >
                                <div className="flex items-center gap-3">
                                  {task.icon ? (
                                    task.icon.startsWith("data:") || task.icon.startsWith("http")
                                      ? <img src={task.icon} alt="" className="w-7 h-7 rounded-lg object-cover" />
                                      : <span className="text-2xl leading-none">{task.icon}</span>
                                  ) : <Minus className="w-6 h-6 text-destructive" />}
                                  <span className="font-bold text-foreground group-hover:text-destructive transition-colors">{task.name}</span>
                                </div>
                                <Badge variant="destructive" className="text-base px-3 py-1 font-bold bg-destructive/20 text-destructive hover:bg-destructive/30">{task.minutes}</Badge>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                    {penalties.filter((t) => !t.taskGroup).length > 0 && (
                      <div>
                        <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground/60 mb-2 pl-1">Ostalo</p>
                        <div className="grid gap-2">
                          {penalties.filter((t) => !t.taskGroup).map((task) => (
                            <button
                              key={task.id}
                              disabled={createEntry.isPending || isCoolingDown}
                              onClick={() => handleApplyTask(task.id, task.name, task.minutes)}
                              className={`group flex items-center justify-between p-4 bg-card border-2 border-transparent rounded-2xl transition-all text-left shadow-sm active:scale-[0.98] ${
                                isCoolingDown ? "opacity-50 cursor-not-allowed" : "hover:bg-destructive/10 hover:border-destructive/30"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                {task.icon ? (
                                  task.icon.startsWith("data:") || task.icon.startsWith("http")
                                    ? <img src={task.icon} alt="" className="w-7 h-7 rounded-lg object-cover" />
                                    : <span className="text-2xl leading-none">{task.icon}</span>
                                ) : <Minus className="w-6 h-6 text-destructive" />}
                                <span className="font-bold text-foreground group-hover:text-destructive transition-colors">{task.name}</span>
                              </div>
                              <Badge variant="destructive" className="text-base px-3 py-1 font-bold bg-destructive/20 text-destructive hover:bg-destructive/30">{task.minutes}</Badge>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar / Recent Activity */}
          <div className="space-y-4">
            <h3 className="text-xl font-display font-bold flex items-center gap-2">
              <History className="w-5 h-5 text-muted-foreground" />
              Nedavna aktivnost
            </h3>

            <Card className="border-border shadow-sm rounded-3xl overflow-hidden">
              <CardContent className="p-0">
                {recentEntries.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground flex flex-col items-center">
                    <Search className="w-8 h-8 mb-3 opacity-20" />
                    <p>Nema aktivnosti.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {recentEntries.slice(0, 8).map((entry) => (
                      <div key={entry.id} className="p-4 hover:bg-muted/50 transition-colors flex items-center justify-between group">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-foreground text-sm truncate">
                            {entry.childName} • {entry.taskName}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {new Date(entry.createdAt).toLocaleDateString("hr-HR")} u{" "}
                            {new Date(entry.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                          <Badge className={entry.minutes > 0 ? "bg-secondary/20 text-secondary border-0 font-bold" : "bg-destructive/20 text-destructive border-0 font-bold"}>
                            {entry.minutes > 0 ? "+" : ""}{entry.minutes}
                          </Badge>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary rounded-lg"
                            onClick={() => openEdit(entry as Entry)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive rounded-lg"
                            onClick={() => setDeleteTarget({ id: entry.id, childId: entry.childId })}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Entry delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Izbriši aktivnost?"
        description="Sigurno želiš izbrisati ovaj zapis? Podaci djeteta će se automatski ažurirati."
        onConfirm={handleDeleteEntryConfirm}
      />

      {/* Entry edit dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && setEditTarget(null)}>
        <DialogContent className="sm:max-w-[420px] rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-display font-bold">Uredi zapis</DialogTitle>
          </DialogHeader>
          {editTarget && (
            <div className="space-y-5 mt-2">
              <div className="space-y-2">
                <Label className="font-bold text-base">Dijete</Label>
                <p className="text-muted-foreground font-semibold">{editTarget.childName}</p>
              </div>
              <div className="space-y-2">
                <Label className="font-bold text-base">Zadatak</Label>
                <Select value={editTaskId} onValueChange={setEditTaskId}>
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue placeholder="Odaberi zadatak" />
                  </SelectTrigger>
                  <SelectContent>
                    {tasks?.map((t) => (
                      <SelectItem key={t.id} value={t.id.toString()}>
                        {t.icon && !t.icon.startsWith("data:") ? `${t.icon} ` : ""}{t.name} ({t.minutes > 0 ? "+" : ""}{t.minutes} min)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="font-bold text-base">Bilješka (opcionalno)</Label>
                <Input
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  placeholder=""
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setEditTarget(null)}>Odustani</Button>
                <Button className="flex-1 rounded-xl font-bold" onClick={handleEditSave} disabled={updateEntry.isPending}>
                  {updateEntry.isPending ? "Sprema..." : "Spremi"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {childDialog}

      {/* Child delete confirm */}
      <ConfirmDialog
        open={!!deleteChildTarget}
        onOpenChange={(open) => !open && setDeleteChildTarget(null)}
        title="Izbriši profil?"
        description={`Sigurno želiš izbrisati profil za ${deleteChildTarget?.name}? Ovo će obrisati sve podatke i povijest ovog djeteta.`}
        onConfirm={handleDeleteChildConfirm}
      />
    </div>
  );
}
