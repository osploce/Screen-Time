import { useState } from "react";
import {
  useListTasks,
  useCreateTask,
  useUpdateTask,
  useDeleteTask,
  getListTasksQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ListTodo, Plus, Pencil, Trash2, CheckCircle, Minus, Printer } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { EmojiPicker } from "@/components/emoji-picker";
import { ConfirmDialog } from "@/components/confirm-dialog";

const taskSchema = z.object({
  name: z.string().min(2, "Naziv mora imati najmanje 2 slova"),
  minutes: z.coerce
    .number()
    .min(1, "Mora biti barem 1 minuta")
    .max(1000),
  category: z.enum(["reward", "penalty"]),
  icon: z.string().optional(),
});

export default function TasksManager() {
  const { data: tasks, isLoading } = useListTasks();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);
  const [isPrintOpen, setIsPrintOpen] = useState(false);
  const [selectedPrint, setSelectedPrint] = useState<Set<number>>(new Set());
  const [printSymbol, setPrintSymbol] = useState<"check" | "cross">("check");

  const openPrintDialog = () => {
    setSelectedPrint(new Set(tasks?.map((t) => t.id) ?? []));
    setIsPrintOpen(true);
  };

  const togglePrint = (id: number) =>
    setSelectedPrint((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const handlePrint = () => {
    const selected = (tasks ?? []).filter((t) => selectedPrint.has(t.id));
    const printRewards = selected.filter((t) => t.category === "reward");
    const printPenalties = selected.filter((t) => t.category === "penalty");
    const sym = printSymbol === "check" ? "✓" : "✗";

    const section = (items: typeof selected, label: string, color: string) =>
      items.length === 0 ? "" : `
        <h2 style="font-size:15px;font-weight:bold;color:${color};margin:18px 0 8px;grid-column:1/-1">${label}</h2>
        ${items.map((t) => `
          <div style="display:flex;align-items:center;gap:7px;padding:5px 2px;border-bottom:1px solid #e5e7eb;font-size:13px;break-inside:avoid">
            <div style="width:22px;height:22px;border:1.5px solid #6b7280;border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:13px;flex-shrink:0;color:#374151">${sym}</div>
            <span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${t.icon ? t.icon + " " : ""}${t.name}</span>
            <span style="font-size:11px;font-weight:bold;color:${t.minutes > 0 ? "#16a34a" : "#dc2626"};white-space:nowrap">${t.minutes > 0 ? "+" : ""}${t.minutes} min</span>
          </div>`).join("")}`;

    const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>ScreenTime — Zadaci i pravila</title>
<style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Arial,sans-serif;padding:20px;color:#111}
.grid{display:grid;grid-template-columns:1fr 1fr 1fr;gap:0 20px}
@media print{body{padding:10px}}</style></head><body>
<div style="display:flex;align-items:center;gap:10px;margin-bottom:4px">
  <span style="font-size:22px">🕐</span>
  <h1 style="font-size:20px;font-weight:bold">ScreenTime — Zadaci i pravila</h1>
</div>
<p style="font-size:11px;color:#6b7280;margin-bottom:10px">${new Date().toLocaleDateString("hr-HR", { day:"2-digit", month:"2-digit", year:"numeric" })}</p>
<div class="grid">${section(printRewards, "✅ Nagrade", "#16a34a")}${section(printPenalties, "❌ Kazne", "#dc2626")}</div>
</body></html>`;

    const win = window.open("", "_blank");
    if (win) {
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => { win.print(); }, 400);
    }
  };

  const form = useForm<z.infer<typeof taskSchema>>({
    resolver: zodResolver(taskSchema),
    defaultValues: { name: "", minutes: 15, category: "reward", icon: "" },
  });

  const onSubmit = (values: z.infer<typeof taskSchema>) => {
    const actualMinutes =
      values.category === "penalty" ? -Math.abs(values.minutes) : Math.abs(values.minutes);
    const payload = { ...values, minutes: actualMinutes };

    if (editingTask) {
      updateTask.mutate(
        { id: editingTask, data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
            setEditingTask(null);
            form.reset({ name: "", minutes: 15, category: "reward", icon: "" });
            setIsCreateOpen(false);
            toast({ title: "Pravilo ažurirano" });
          },
        }
      );
    } else {
      createTask.mutate(
        { data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
            setIsCreateOpen(false);
            form.reset({ name: "", minutes: 15, category: "reward", icon: "" });
            toast({ title: "Pravilo dodano" });
          },
        }
      );
    }
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    deleteTask.mutate(
      { id: deleteTarget.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
          setDeleteTarget(null);
          toast({ title: "Pravilo obrisano" });
        },
      }
    );
  };

  const openEdit = (task: {
    id: number;
    name: string;
    minutes: number;
    category: string;
    icon?: string | null;
  }) => {
    form.setValue("name", task.name);
    form.setValue("minutes", Math.abs(task.minutes));
    form.setValue("category", task.category as "reward" | "penalty");
    form.setValue("icon", task.icon ?? "");
    setEditingTask(task.id);
    setIsCreateOpen(true);
  };

  const rewards = tasks?.filter((t) => t.category === "reward") || [];
  const penalties = tasks?.filter((t) => t.category === "penalty") || [];

  const TaskIcon = ({ icon, category }: { icon?: string | null; category: string }) => {
    if (!icon) return category === "reward" ? <span className="text-2xl">⭐</span> : <span className="text-2xl">⚠️</span>;
    if (icon.startsWith("data:") || icon.startsWith("http")) {
      return <img src={icon} alt="icon" className="w-8 h-8 object-cover rounded-lg" />;
    }
    return <span className="text-2xl">{icon}</span>;
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-extrabold tracking-tight">Zadaci i pravila</h1>
          <p className="text-muted-foreground text-lg">Definiraj kako se zarađuje ili gubi vrijeme.</p>
        </div>

        <div className="flex gap-2">
          <Button
            size="lg"
            variant="outline"
            className="rounded-full font-bold"
            onClick={openPrintDialog}
            disabled={!tasks?.length}
          >
            <Printer className="mr-2 w-5 h-5" /> Ispiši
          </Button>

          <Dialog open={isPrintOpen} onOpenChange={setIsPrintOpen}>
            <DialogContent className="sm:max-w-[620px] rounded-3xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="text-2xl font-display font-bold flex items-center gap-2">
                  <Printer className="w-6 h-6" /> Ispis zadataka i pravila
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-5 mt-2">
                {/* Symbol picker */}
                <div className="space-y-2">
                  <p className="font-bold text-sm text-muted-foreground uppercase tracking-wide">Simbol u kućici</p>
                  <div className="flex gap-3">
                    {(["check", "cross"] as const).map((sym) => (
                      <button
                        key={sym}
                        onClick={() => setPrintSymbol(sym)}
                        className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border-2 font-bold text-base transition-all ${
                          printSymbol === sym
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border text-muted-foreground hover:border-primary/40"
                        }`}
                      >
                        <span className="w-6 h-6 border-[1.5px] border-current rounded flex items-center justify-center text-sm">
                          {sym === "check" ? "✓" : "✗"}
                        </span>
                        {sym === "check" ? "Kvačica" : "Iksić"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Select all / none */}
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm text-muted-foreground uppercase tracking-wide">Odaberi zadatke</p>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" className="h-7 text-xs rounded-lg"
                      onClick={() => setSelectedPrint(new Set(tasks?.map((t) => t.id) ?? []))}>
                      Sve
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 text-xs rounded-lg"
                      onClick={() => setSelectedPrint(new Set())}>
                      Ništa
                    </Button>
                  </div>
                </div>

                {/* Rewards */}
                {rewards.length > 0 && (
                  <div className="space-y-2">
                    <p className="font-bold text-secondary flex items-center gap-1.5"><CheckCircle className="w-4 h-4" /> Nagrade</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {rewards.map((t) => (
                        <label key={t.id} className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-muted/50 cursor-pointer">
                          <Checkbox
                            id={`p-${t.id}`}
                            checked={selectedPrint.has(t.id)}
                            onCheckedChange={() => togglePrint(t.id)}
                          />
                          <span className="text-sm">{t.icon && <span className="mr-1">{t.icon}</span>}{t.name}</span>
                          <span className="ml-auto text-xs font-bold text-secondary">+{t.minutes}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Penalties */}
                {penalties.length > 0 && (
                  <div className="space-y-2">
                    <p className="font-bold text-destructive flex items-center gap-1.5"><Minus className="w-4 h-4" /> Kazne</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {penalties.map((t) => (
                        <label key={t.id} className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-muted/50 cursor-pointer">
                          <Checkbox
                            id={`p-${t.id}`}
                            checked={selectedPrint.has(t.id)}
                            onCheckedChange={() => togglePrint(t.id)}
                          />
                          <span className="text-sm">{t.icon && <span className="mr-1">{t.icon}</span>}{t.name}</span>
                          <span className="ml-auto text-xs font-bold text-destructive">{t.minutes}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <Button
                  className="w-full h-12 rounded-xl font-bold text-base"
                  disabled={selectedPrint.size === 0}
                  onClick={handlePrint}
                >
                  <Printer className="mr-2 w-5 h-5" />
                  Ispiši odabrane ({selectedPrint.size})
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog
            open={isCreateOpen}
            onOpenChange={(open) => {
              setIsCreateOpen(open);
              if (!open) {
                setEditingTask(null);
                form.reset({ name: "", minutes: 15, category: "reward", icon: "" });
              }
            }}
          >
          <DialogTrigger asChild>
            <Button size="lg" className="rounded-full font-bold">
              <Plus className="mr-2 w-5 h-5" /> Stvori pravilo
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] rounded-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-display font-bold">
                {editingTask ? "Uredi pravilo" : "Novo pravilo"}
              </DialogTitle>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 mt-4">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-bold text-base">Vrsta</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 rounded-xl text-base font-bold">
                            <SelectValue placeholder="Odaberi vrstu" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="reward">Nagrada (zarada vremena)</SelectItem>
                          <SelectItem value="penalty">Kazna (gubitak vremena)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-bold text-base">Naziv pravila</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="npr. Sređivanje sobe"
                          className="h-12 text-base rounded-xl"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="minutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-bold text-base">Minute</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          className="h-12 text-base rounded-xl font-mono"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="icon"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-bold text-base">Ikona / emoji</FormLabel>
                      <FormControl>
                        <EmojiPicker value={field.value ?? ""} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full h-12 rounded-xl font-bold text-lg"
                  disabled={createTask.isPending || updateTask.isPending}
                >
                  {createTask.isPending || updateTask.isPending ? "Spremanje..." : "Spremi pravilo"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-64 rounded-3xl" />
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      ) : tasks?.length === 0 ? (
        <Card className="border-dashed">
          <div className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
            <ListTodo className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-lg">Još nema pravila.</p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="text-2xl font-display font-bold text-secondary flex items-center gap-2">
              <CheckCircle className="w-6 h-6" /> Nagrade
            </h2>
            <div className="space-y-3">
              {rewards.length === 0 ? (
                <p className="text-muted-foreground">Još nema nagrada.</p>
              ) : (
                rewards.map((task) => (
                  <Card
                    key={task.id}
                    className="rounded-2xl border-2 hover:border-secondary/30 transition-colors shadow-sm"
                  >
                    <div className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center overflow-hidden">
                          <TaskIcon icon={task.icon} category="reward" />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{task.name}</h3>
                          <Badge className="bg-secondary/20 text-secondary hover:bg-secondary/30 font-bold border-0 mt-1">
                            +{task.minutes} min
                          </Badge>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-primary rounded-xl"
                          onClick={() => openEdit(task)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive rounded-xl"
                          onClick={() => setDeleteTarget({ id: task.id, name: task.name })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl font-display font-bold text-destructive flex items-center gap-2">
              <Minus className="w-6 h-6" /> Kazne
            </h2>
            <div className="space-y-3">
              {penalties.length === 0 ? (
                <p className="text-muted-foreground">Još nema kazni.</p>
              ) : (
                penalties.map((task) => (
                  <Card
                    key={task.id}
                    className="rounded-2xl border-2 hover:border-destructive/30 transition-colors shadow-sm"
                  >
                    <div className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-destructive/10 flex items-center justify-center overflow-hidden">
                          <TaskIcon icon={task.icon} category="penalty" />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg">{task.name}</h3>
                          <Badge
                            variant="destructive"
                            className="bg-destructive/20 text-destructive hover:bg-destructive/30 font-bold border-0 mt-1"
                          >
                            {task.minutes} min
                          </Badge>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-primary rounded-xl"
                          onClick={() => openEdit(task)}
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive rounded-xl"
                          onClick={() => setDeleteTarget({ id: task.id, name: task.name })}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Izbriši pravilo?"
        description={`Sigurno želiš izbrisati pravilo "${deleteTarget?.name}"? Postojeći zapisi u povijesti neće biti obrisani.`}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
