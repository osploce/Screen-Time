import { useState } from "react";
import { 
  useListEntries, 
  useListChildren,
  useDeleteEntry,
  getListEntriesQueryKey,
  getGetSummaryQueryKey,
  getListChildEntriesQueryKey,
  getGetChildBalanceQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { History, Filter, Trash2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

export default function HistoryLog() {
  const { data: entries, isLoading: entriesLoading } = useListEntries();
  const { data: children, isLoading: childrenLoading } = useListChildren();
  const deleteEntry = useDeleteEntry();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterChildId, setFilterChildId] = useState<string>("all");

  const handleDelete = (id: number, childId: number) => {
    if (confirm("Delete this entry? It will update the child's balance.")) {
      deleteEntry.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListEntriesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListChildEntriesQueryKey(childId) });
          queryClient.invalidateQueries({ queryKey: getGetChildBalanceQueryKey(childId) });
          toast({ title: "Entry deleted successfully" });
        }
      });
    }
  };

  const filteredEntries = entries?.filter(e => filterChildId === "all" || e.childId.toString() === filterChildId) || [];

  if (entriesLoading || childrenLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-1/3" />
        <Skeleton className="h-10 w-full max-w-xs" />
        <div className="space-y-3 mt-8">
          {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-extrabold tracking-tight">History Log</h1>
          <p className="text-muted-foreground text-lg">Full record of all time changes.</p>
        </div>

        <div className="w-full sm:w-64 flex items-center gap-2">
          <Filter className="w-5 h-5 text-muted-foreground" />
          <Select value={filterChildId} onValueChange={setFilterChildId}>
            <SelectTrigger className="h-12 rounded-xl font-bold bg-card border-2">
              <SelectValue placeholder="Filter by child" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Children</SelectItem>
              {children?.map(c => (
                <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Card className="rounded-3xl border-2 shadow-sm overflow-hidden bg-card">
        <CardContent className="p-0">
          {filteredEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-16 text-center text-muted-foreground">
              <History className="w-12 h-12 mb-4 opacity-20" />
              <p className="text-lg">No entries found.</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filteredEntries.map(entry => {
                const date = new Date(entry.createdAt);
                const isPositive = entry.minutes > 0;
                
                return (
                  <div key={entry.id} className="p-5 flex items-center justify-between hover:bg-muted/30 transition-colors">
                    <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-6">
                      <div className="w-32 flex-shrink-0 text-sm font-bold text-muted-foreground">
                        {date.toLocaleDateString()} <br className="hidden md:block" />
                        <span className="font-normal">{date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-lg text-foreground">{entry.childName}</span>
                          <span className="text-muted-foreground text-sm font-bold opacity-60">•</span>
                          <span className="font-bold text-foreground opacity-80">{entry.taskName}</span>
                        </div>
                        {entry.note && (
                          <p className="text-sm text-muted-foreground">{entry.note}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <Badge 
                        className={`text-lg px-4 py-1.5 font-bold border-0 ${
                          isPositive 
                            ? "bg-secondary/20 text-secondary hover:bg-secondary/30" 
                            : "bg-destructive/20 text-destructive hover:bg-destructive/30"
                        }`}
                      >
                        {isPositive ? '+' : ''}{entry.minutes} min
                      </Badge>
                      
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-muted-foreground hover:text-destructive rounded-xl opacity-0 group-hover:opacity-100 md:opacity-100 transition-opacity"
                        onClick={() => handleDelete(entry.id, entry.childId)}
                      >
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
