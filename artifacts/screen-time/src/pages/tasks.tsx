import { useState } from "react";
import { 
  useListTasks, 
  useCreateTask, 
  useUpdateTask, 
  useDeleteTask,
  getListTasksQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  Card, CardContent, CardHeader, CardTitle, CardDescription 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage 
} from "@/components/ui/form";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger 
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ListTodo, Plus, Pencil, Trash2, CheckCircle, Minus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const taskSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  minutes: z.coerce.number().min(-1000).max(1000).refine(val => val !== 0, "Minutes cannot be zero"),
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

  const form = useForm<z.infer<typeof taskSchema>>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      name: "",
      minutes: 15,
      category: "reward",
      icon: "🌟"
    },
  });

  const onSubmit = (values: z.infer<typeof taskSchema>) => {
    // Ensure minutes are correctly signed based on category
    const actualMinutes = values.category === "penalty" ? -Math.abs(values.minutes) : Math.abs(values.minutes);
    
    const payload = {
      ...values,
      minutes: actualMinutes
    };

    if (editingTask) {
      updateTask.mutate(
        { id: editingTask, data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
            setEditingTask(null);
            form.reset();
            setIsCreateOpen(false);
            toast({ title: "Rule updated successfully" });
          }
        }
      );
    } else {
      createTask.mutate(
        { data: payload },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
            setIsCreateOpen(false);
            form.reset();
            toast({ title: "Rule added successfully" });
          }
        }
      );
    }
  };

  const handleDelete = (id: number, name: string) => {
    if (confirm(`Delete rule "${name}"?`)) {
      deleteTask.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListTasksQueryKey() });
            toast({ title: "Rule removed" });
          }
        }
      );
    }
  };

  const openEdit = (task: any) => {
    form.setValue("name", task.name);
    form.setValue("minutes", Math.abs(task.minutes));
    form.setValue("category", task.category);
    form.setValue("icon", task.icon || "");
    setEditingTask(task.id);
    setIsCreateOpen(true);
  };

  const rewards = tasks?.filter(t => t.category === "reward") || [];
  const penalties = tasks?.filter(t => t.category === "penalty") || [];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-extrabold tracking-tight">Tasks & Rules</h1>
          <p className="text-muted-foreground text-lg">Define how time is earned or lost.</p>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={(open) => {
          setIsCreateOpen(open);
          if (!open) {
            setEditingTask(null);
            form.reset({ name: "", minutes: 15, category: "reward", icon: "🌟" });
          }
        }}>
          <DialogTrigger asChild>
            <Button size="lg" className="rounded-full font-bold">
              <Plus className="mr-2 w-5 h-5" /> Create Rule
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] rounded-3xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-display font-bold">
                {editingTask ? "Edit Rule" : "Create Rule"}
              </DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mt-4">
                
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-bold text-base">Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 rounded-xl text-lg font-bold">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="reward">Reward (Earn Time)</SelectItem>
                          <SelectItem value="penalty">Penalty (Lose Time)</SelectItem>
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
                      <FormLabel className="font-bold text-base">Rule Name</FormLabel>
                      <FormControl>
                        <Input placeholder="E.g. Clean room" className="h-12 text-lg rounded-xl" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="minutes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="font-bold text-base">Minutes</FormLabel>
                        <FormControl>
                          <Input type="number" min="1" className="h-12 text-lg rounded-xl font-mono" {...field} />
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
                        <FormLabel className="font-bold text-base">Icon (Emoji)</FormLabel>
                        <FormControl>
                          <Input placeholder="🌟" className="h-12 text-lg rounded-xl text-center" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Button type="submit" className="w-full h-12 rounded-xl font-bold text-lg mt-4" disabled={createTask.isPending || updateTask.isPending}>
                  {createTask.isPending || updateTask.isPending ? "Saving..." : "Save Rule"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <Skeleton className="h-64 rounded-3xl" />
          <Skeleton className="h-64 rounded-3xl" />
        </div>
      ) : tasks?.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
            <ListTodo className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-lg">No rules created yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Rewards Column */}
          <div className="space-y-4">
            <h2 className="text-2xl font-display font-bold text-secondary flex items-center gap-2">
              <CheckCircle className="w-6 h-6" /> Rewards
            </h2>
            <div className="space-y-3">
              {rewards.length === 0 ? <p className="text-muted-foreground">No rewards yet.</p> : rewards.map(task => (
                <Card key={task.id} className="rounded-2xl border-2 hover:border-secondary/30 transition-colors shadow-sm overflow-hidden">
                  <div className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center text-2xl">
                        {task.icon || "✨"}
                      </div>
                      <div>
                        <h3 className="font-bold text-lg">{task.name}</h3>
                        <Badge className="bg-secondary/20 text-secondary hover:bg-secondary/30 font-bold border-0 mt-1">
                          +{task.minutes} min
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary rounded-xl" onClick={() => openEdit(task)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive rounded-xl" onClick={() => handleDelete(task.id, task.name)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Penalties Column */}
          <div className="space-y-4">
            <h2 className="text-2xl font-display font-bold text-destructive flex items-center gap-2">
              <Minus className="w-6 h-6" /> Penalties
            </h2>
            <div className="space-y-3">
              {penalties.length === 0 ? <p className="text-muted-foreground">No penalties yet.</p> : penalties.map(task => (
                <Card key={task.id} className="rounded-2xl border-2 hover:border-destructive/30 transition-colors shadow-sm overflow-hidden">
                  <div className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-destructive/10 flex items-center justify-center text-2xl">
                        {task.icon || "⚠️"}
                      </div>
                      <div>
                        <h3 className="font-bold text-lg">{task.name}</h3>
                        <Badge variant="destructive" className="bg-destructive/20 text-destructive hover:bg-destructive/30 font-bold border-0 mt-1">
                          {task.minutes} min
                        </Badge>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary rounded-xl" onClick={() => openEdit(task)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive rounded-xl" onClick={() => handleDelete(task.id, task.name)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
