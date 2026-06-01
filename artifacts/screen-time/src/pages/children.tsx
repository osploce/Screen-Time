import { useState } from "react";
import {
  useListChildren,
  useCreateChild,
  useUpdateChild,
  useDeleteChild,
  getListChildrenQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Plus, Pencil, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { AvatarPicker, AvatarDisplay } from "@/components/avatar-picker";
import { ConfirmDialog } from "@/components/confirm-dialog";

const childSchema = z.object({
  name: z.string().min(2, "Ime mora imati najmanje 2 slova"),
  avatar: z.string().min(1, "Odaberi izgled profila"),
});

export default function ChildrenManager() {
  const { data: children, isLoading } = useListChildren();
  const createChild = useCreateChild();
  const updateChild = useUpdateChild();
  const deleteChild = useDeleteChild();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);

  const form = useForm<z.infer<typeof childSchema>>({
    resolver: zodResolver(childSchema),
    defaultValues: { name: "", avatar: "#FF6B35" },
  });

  const onSubmit = (values: z.infer<typeof childSchema>) => {
    if (editingChild) {
      updateChild.mutate(
        { id: editingChild, data: values },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey() });
            setEditingChild(null);
            setIsFormOpen(false);
            form.reset({ name: "", avatar: "#FF6B35" });
            toast({ title: "Profil ažuriran" });
          },
        }
      );
    } else {
      createChild.mutate(
        { data: values },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey() });
            setIsFormOpen(false);
            form.reset({ name: "", avatar: "#FF6B35" });
            toast({ title: "Dijete dodano" });
          },
        }
      );
    }
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    deleteChild.mutate(
      { id: deleteTarget.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListChildrenQueryKey() });
          setDeleteTarget(null);
          toast({ title: "Profil obrisan" });
        },
      }
    );
  };

  const openEdit = (child: { id: number; name: string; avatar: string }) => {
    form.setValue("name", child.name);
    form.setValue("avatar", child.avatar);
    setEditingChild(child.id);
    setIsFormOpen(true);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-extrabold tracking-tight">Djeca</h1>
          <p className="text-muted-foreground text-lg">Upravljaj profilima i izgledom.</p>
        </div>

        <Dialog
          open={isFormOpen}
          onOpenChange={(open) => {
            setIsFormOpen(open);
            if (!open) {
              setEditingChild(null);
              form.reset({ name: "", avatar: "#FF6B35" });
            }
          }}
        >
          <DialogTrigger asChild>
            <Button size="lg" className="rounded-full font-bold">
              <Plus className="mr-2 w-5 h-5" /> Dodaj dijete
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] rounded-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-display font-bold">
                {editingChild ? "Uredi profil" : "Novi profil"}
              </DialogTitle>
            </DialogHeader>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 mt-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="font-bold text-base">Ime djeteta</FormLabel>
                      <FormControl>
                        <Input placeholder="npr. Emma" className="h-12 text-lg rounded-xl" {...field} />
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
                      <FormLabel className="font-bold text-base">Izgled profila</FormLabel>
                      <FormControl>
                        <AvatarPicker value={field.value} onChange={field.onChange} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full h-12 rounded-xl font-bold text-lg"
                  disabled={createChild.isPending || updateChild.isPending}
                >
                  {createChild.isPending || updateChild.isPending ? "Spremanje..." : "Spremi profil"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-3xl" />
          ))}
        </div>
      ) : children?.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
            <Users className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-lg">Još nema dodanih profila.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {children?.map((child) => (
            <Card
              key={child.id}
              className="rounded-3xl border-2 hover:border-border/80 transition-colors shadow-sm overflow-hidden"
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <AvatarDisplay avatar={child.avatar} name={child.name} size="lg" />
                    <div>
                      <h3 className="text-2xl font-display font-bold text-foreground leading-none">
                        {child.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">Aktivan profil</p>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-primary rounded-xl"
                      onClick={() => openEdit(child)}
                    >
                      <Pencil className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-xl"
                      onClick={() => setDeleteTarget({ id: child.id, name: child.name })}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Izbriši profil?"
        description={`Sigurno želiš izbrisati profil za ${deleteTarget?.name}? Ovo će obrisati i svu povijest i saldo.`}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
