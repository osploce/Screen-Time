import { useState } from "react";
import { 
  useListChildren, 
  useCreateChild, 
  useUpdateChild, 
  useDeleteChild,
  getListChildrenQueryKey 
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
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Plus, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const COLORS = [
  "#FF6B35", // Coral
  "#4ECDC4", // Sky Blue
  "#FFD166", // Yellow
  "#EF476F", // Pink/Red
  "#118AB2", // Deep Blue
  "#06D6A0", // Mint
];

const childSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  avatar: z.string().min(1, "Please select a color"),
});

export default function ChildrenManager() {
  const { data: children, isLoading } = useListChildren();
  const createChild = useCreateChild();
  const updateChild = useUpdateChild();
  const deleteChild = useDeleteChild();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<number | null>(null);

  const form = useForm<z.infer<typeof childSchema>>({
    resolver: zodResolver(childSchema),
    defaultValues: {
      name: "",
      avatar: COLORS[0],
    },
  });

  const onSubmit = (values: z.infer<typeof childSchema>) => {
    if (editingChild) {
      updateChild.mutate(
        { id: editingChild, data: values },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey() });
            setEditingChild(null);
            form.reset();
            toast({ title: "Child updated successfully" });
          }
        }
      );
    } else {
      createChild.mutate(
        { data: values },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey() });
            setIsCreateOpen(false);
            form.reset();
            toast({ title: "Child added successfully" });
          }
        }
      );
    }
  };

  const handleDelete = (id: number, name: string) => {
    if (confirm(`Are you sure you want to delete ${name}? This will remove all their history.`)) {
      deleteChild.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey() });
            toast({ title: "Child removed" });
          }
        }
      );
    }
  };

  const openEdit = (child: any) => {
    form.setValue("name", child.name);
    form.setValue("avatar", child.avatar);
    setEditingChild(child.id);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-extrabold tracking-tight">Children</h1>
          <p className="text-muted-foreground text-lg">Manage profiles and colors.</p>
        </div>

        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="rounded-full font-bold">
              <Plus className="mr-2 w-5 h-5" /> Add Child
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px] rounded-3xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-display font-bold">Add New Child</DialogTitle>
            </DialogHeader>
            
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mt-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-bold text-base">Name</FormLabel>
                      <FormControl>
                        <Input placeholder="E.g. Emma" className="h-12 text-lg rounded-xl" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="avatar"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-bold text-base">Profile Color</FormLabel>
                      <FormControl>
                        <div className="flex flex-wrap gap-3">
                          {COLORS.map((color) => (
                            <button
                              key={color}
                              type="button"
                              onClick={() => field.onChange(color)}
                              className={`w-12 h-12 rounded-full transition-transform ${
                                field.value === color 
                                  ? "scale-110 ring-4 ring-offset-2 ring-primary" 
                                  : "hover:scale-105"
                              }`}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full h-12 rounded-xl font-bold text-lg mt-4" disabled={createChild.isPending}>
                  {createChild.isPending ? "Adding..." : "Add Profile"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-32 rounded-3xl" />)}
        </div>
      ) : children?.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
            <Users className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-lg">No children added yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {children?.map((child) => (
            <Card key={child.id} className="rounded-3xl border-2 hover:border-border/80 transition-colors shadow-sm overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-16 h-16 rounded-2xl flex items-center justify-center text-white text-2xl font-bold shadow-inner"
                      style={{ backgroundColor: child.avatar }}
                    >
                      {child.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-2xl font-display font-bold text-foreground leading-none">{child.name}</h3>
                      <p className="text-sm text-muted-foreground mt-1">Profile active</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary rounded-xl" onClick={() => { openEdit(child); setIsCreateOpen(true); }}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-xl" onClick={() => handleDelete(child.id, child.name)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
