import { useState, useMemo } from "react";
import {
  useListChildren,
  useListTasks,
  useCreateEntry,
  useUpdateEntry,
  useDeleteEntry,
  useGetSummary,
  getListChildEntriesQueryKey,
  getGetChildBalanceQueryKey,
  getGetSummaryQueryKey,
  getListEntriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Minus, Search, CheckCircle, Zap, History, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { AvatarDisplay } from "@/components/avatar-picker";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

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

export default function Dashboard() {
  const { data: children, isLoading: childrenLoading } = useListChildren();
  const { data: tasks, isLoading: tasksLoading } = useListTasks();
  const { data: summary, isLoading: summaryLoading } = useGetSummary();
  const createEntry = useCreateEntry();
  const updateEntry = useUpdateEntry();
  const deleteEntry = useDeleteEntry();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; childId: number } | null>(null);
  const [editTarget, setEditTarget] = useState<Entry | null>(null);
  const [editTaskId, setEditTaskId] = useState<string>("");
  const [editNote, setEditNote] = useState<string>("");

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

  const handleApplyTask = (taskId: number, taskName: string, minutes: number) => {
    if (!activeChild) return;
    createEntry.mutate(
      { data: { childId: activeChild.id, taskId } },
      {
        onSuccess: () => {
          toast({
            title: minutes > 0 ? "Vrijeme dodano!" : "Vrijeme oduzeto",
            description: `${minutes > 0 ? "+" : ""}${minutes} min za ${activeChild.name} — ${taskName}`,
          });
          invalidateAll(activeChild.id);
        },
      }
    );
  };

  const handleDeleteConfirm = () => {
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
      <div className="text-center py-20 px-4 animate-in fade-in zoom-in-95 duration-500">
        <div className="bg-primary/10 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
          <Zap className="w-12 h-12 text-primary" />
        </div>
        <h2 className="text-3xl font-display font-bold mb-4 text-foreground">Dobrodošli u Ekransko Vrijeme!</h2>
        <p className="text-muted-foreground text-lg mb-8 max-w-md mx-auto">
          Dodaj prvi profil djeteta za početak upravljanja ekranskim vremenom.
        </p>
        <Button size="lg" className="rounded-full h-14 px-8 text-lg font-bold" onClick={() => (window.location.href = "/children")}>
          <Plus className="mr-2 w-6 h-6" /> Dodaj profil djeteta
        </Button>
      </div>
    );
  }

  const rewards = tasks?.filter((t) => t.minutes > 0 && t.isActive) || [];
  const penalties = tasks?.filter((t) => t.minutes < 0 && t.isActive) || [];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header & Child Selector */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl md:text-5xl font-display font-extrabold tracking-tight text-foreground mb-2">Nadzorna ploča</h1>
          <p className="text-muted-foreground text-lg">Tko danas zarađuje vrijeme?</p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 md:mx-0 md:px-0">
          {children.map((child) => (
            <button
              key={child.id}
              onClick={() => setSelectedChildId(child.id)}
              className={`flex-shrink-0 flex items-center gap-3 px-5 py-3 rounded-full transition-colors duration-200 font-bold text-lg border-2 ${
                activeChild?.id === child.id
                  ? "bg-primary text-primary-foreground border-primary shadow-md"
                  : "bg-card text-muted-foreground border-transparent hover:border-border hover:bg-muted"
              }`}
            >
              <AvatarDisplay avatar={child.avatar} name={child.name} size="sm" />
              {child.name}
            </button>
          ))}
        </div>
      </div>

      {activeChild && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Action Area */}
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

            {/* Quick Apply Actions */}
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
                  <div className="grid gap-3">
                    {rewards.map((task) => (
                      <button
                        key={task.id}
                        disabled={createEntry.isPending}
                        onClick={() => handleApplyTask(task.id, task.name, task.minutes)}
                        className="group flex items-center justify-between p-4 bg-card hover:bg-secondary/10 border-2 border-transparent hover:border-secondary/30 rounded-2xl transition-all text-left shadow-sm active:scale-[0.98]"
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
                  <div className="grid gap-3">
                    {penalties.map((task) => (
                      <button
                        key={task.id}
                        disabled={createEntry.isPending}
                        onClick={() => handleApplyTask(task.id, task.name, task.minutes)}
                        className="group flex items-center justify-between p-4 bg-card hover:bg-destructive/10 border-2 border-transparent hover:border-destructive/30 rounded-2xl transition-all text-left shadow-sm active:scale-[0.98]"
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
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => openEdit(entry as Entry)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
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

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Izbriši aktivnost?"
        description="Sigurno želiš izbrisati ovaj zapis? Saldo djeteta će se automatski ažurirati."
        onConfirm={handleDeleteConfirm}
      />

      {/* Edit dialog */}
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
                  placeholder="npr. zaslužio nagradu"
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
    </div>
  );
}
