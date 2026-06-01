import { useState, useMemo } from "react";
import {
  useListEntries,
  useListChildren,
  useDeleteEntry,
  getListEntriesQueryKey,
  getGetSummaryQueryKey,
  getListChildEntriesQueryKey,
  getGetChildBalanceQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { History, Filter, Trash2, Calendar, CalendarDays, CalendarRange } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ConfirmDialog } from "@/components/confirm-dialog";

type GroupBy = "day" | "month" | "year";

function getGroupKey(date: Date, groupBy: GroupBy): string {
  if (groupBy === "day") {
    return date.toLocaleDateString("hr-HR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  if (groupBy === "month") {
    return date.toLocaleDateString("hr-HR", { month: "long", year: "numeric" });
  }
  return date.getFullYear().toString();
}

export default function HistoryLog() {
  const { data: entries, isLoading: entriesLoading } = useListEntries();
  const { data: children, isLoading: childrenLoading } = useListChildren();
  const deleteEntry = useDeleteEntry();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterChildId, setFilterChildId] = useState<string>("all");
  const [groupBy, setGroupBy] = useState<GroupBy>("day");
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; childId: number } | null>(null);

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    const { id, childId } = deleteTarget;
    deleteEntry.mutate(
      { id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListEntriesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetSummaryQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListChildEntriesQueryKey(childId) });
          queryClient.invalidateQueries({ queryKey: getGetChildBalanceQueryKey(childId) });
          setDeleteTarget(null);
          toast({ title: "Zapis obrisan" });
        },
      }
    );
  };

  const filteredEntries = useMemo(
    () =>
      (entries || []).filter(
        (e) => filterChildId === "all" || e.childId.toString() === filterChildId
      ),
    [entries, filterChildId]
  );

  const grouped = useMemo(() => {
    const groups: Record<string, typeof filteredEntries> = {};
    for (const entry of filteredEntries) {
      const key = getGroupKey(new Date(entry.createdAt), groupBy);
      if (!groups[key]) groups[key] = [];
      groups[key].push(entry);
    }
    return groups;
  }, [filteredEntries, groupBy]);

  if (entriesLoading || childrenLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-1/3" />
        <div className="flex gap-3">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-56" />
        </div>
        <div className="space-y-3 mt-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-display font-extrabold tracking-tight">Povijest</h1>
          <p className="text-muted-foreground text-lg">Puni zapis svih promjena vremena.</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <Select value={filterChildId} onValueChange={setFilterChildId}>
            <SelectTrigger className="h-10 rounded-xl font-bold bg-card border-2 w-44">
              <SelectValue placeholder="Filtriraj po djetetu" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Sva djeca</SelectItem>
              {children?.map((c) => (
                <SelectItem key={c.id} value={c.id.toString()}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
          <Button
            variant={groupBy === "day" ? "default" : "ghost"}
            size="sm"
            className="rounded-lg font-bold gap-1.5"
            onClick={() => setGroupBy("day")}
          >
            <CalendarDays className="w-4 h-4" />
            Dan
          </Button>
          <Button
            variant={groupBy === "month" ? "default" : "ghost"}
            size="sm"
            className="rounded-lg font-bold gap-1.5"
            onClick={() => setGroupBy("month")}
          >
            <Calendar className="w-4 h-4" />
            Mjesec
          </Button>
          <Button
            variant={groupBy === "year" ? "default" : "ghost"}
            size="sm"
            className="rounded-lg font-bold gap-1.5"
            onClick={() => setGroupBy("year")}
          >
            <CalendarRange className="w-4 h-4" />
            Godina
          </Button>
        </div>

        {filteredEntries.length > 0 && (
          <span className="text-sm text-muted-foreground ml-auto">
            {filteredEntries.length} {filteredEntries.length === 1 ? "zapis" : "zapisa"}
          </span>
        )}
      </div>

      {filteredEntries.length === 0 ? (
        <Card className="rounded-3xl border-2 shadow-sm bg-card">
          <CardContent className="flex flex-col items-center justify-center p-16 text-center text-muted-foreground">
            <History className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-lg">Nema pronađenih zapisa.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([groupLabel, groupEntries]) => {
            const groupTotal = groupEntries.reduce((sum, e) => sum + e.minutes, 0);
            return (
              <div key={groupLabel} className="space-y-2">
                <div className="flex items-center gap-3 px-1">
                  <h3 className="font-display font-bold text-lg capitalize text-foreground">
                    {groupLabel}
                  </h3>
                  <div className="flex-1 h-px bg-border" />
                  <Badge
                    className={`font-bold text-sm border-0 ${
                      groupTotal >= 0
                        ? "bg-secondary/20 text-secondary"
                        : "bg-destructive/20 text-destructive"
                    }`}
                  >
                    {groupTotal > 0 ? "+" : ""}{groupTotal} min
                  </Badge>
                </div>

                <Card className="rounded-3xl border-2 shadow-sm overflow-hidden bg-card">
                  <CardContent className="p-0">
                    <div className="divide-y divide-border">
                      {groupEntries.map((entry) => {
                        const date = new Date(entry.createdAt);
                        const isPositive = entry.minutes > 0;
                        return (
                          <div
                            key={entry.id}
                            className="p-5 flex items-center justify-between hover:bg-muted/30 transition-colors group"
                          >
                            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-6 min-w-0">
                              <div className="w-28 flex-shrink-0 text-sm font-bold text-muted-foreground">
                                {groupBy === "year"
                                  ? date.toLocaleDateString("hr-HR", { day: "numeric", month: "short" })
                                  : groupBy === "month"
                                  ? date.toLocaleDateString("hr-HR", { day: "numeric", weekday: "short" })
                                  : null}
                                <span
                                  className={`${groupBy === "day" ? "" : "block"} font-normal`}
                                >
                                  {date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                </span>
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                  <span className="font-bold text-base text-foreground">
                                    {entry.childName}
                                  </span>
                                  <span className="text-muted-foreground text-sm opacity-60">•</span>
                                  <span className="font-semibold text-foreground opacity-80 text-sm">
                                    {entry.taskName}
                                  </span>
                                </div>
                                {entry.note && (
                                  <p className="text-sm text-muted-foreground truncate">{entry.note}</p>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 flex-shrink-0">
                              <Badge
                                className={`text-base px-3 py-1 font-bold border-0 ${
                                  isPositive
                                    ? "bg-secondary/20 text-secondary"
                                    : "bg-destructive/20 text-destructive"
                                }`}
                              >
                                {isPositive ? "+" : ""}{entry.minutes} min
                              </Badge>

                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-muted-foreground hover:text-destructive rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={() =>
                                  setDeleteTarget({ id: entry.id, childId: entry.childId })
                                }
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Izbriši zapis?"
        description="Sigurno želiš izbrisati ovaj zapis? Saldo djeteta će se automatski ažurirati."
        onConfirm={handleDeleteConfirm}
      />
    </div>
  );
}
