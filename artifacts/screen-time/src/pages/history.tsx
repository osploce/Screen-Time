import { useState, useMemo } from "react";
import {
  useListEntries,
  useListChildren,
  useListTasks,
  useDeleteEntry,
  useUpdateEntry,
  getListEntriesQueryKey,
  getGetSummaryQueryKey,
  getListChildEntriesQueryKey,
  getGetChildBalanceQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { History, Filter, Trash2, Calendar, CalendarDays, CalendarRange, List, Table2, BarChart2, ChevronLeft, ChevronRight, Pencil } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from "recharts";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addDays, addMonths, subMonths, isSameMonth, isSameDay, format,
} from "date-fns";
import { hr } from "date-fns/locale";

type GroupBy = "day" | "month" | "year";
type ViewMode = "list" | "table" | "calendar" | "chart";

function getGroupKey(date: Date, groupBy: GroupBy): string {
  if (groupBy === "day") return format(date, "EEEE, d. MMMM yyyy.", { locale: hr });
  if (groupBy === "month") return format(date, "MMMM yyyy.", { locale: hr });
  return String(date.getFullYear());
}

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

export default function HistoryLog() {
  const { data: entries, isLoading: entriesLoading } = useListEntries();
  const { data: children, isLoading: childrenLoading } = useListChildren();
  const { data: tasks } = useListTasks();
  const deleteEntry = useDeleteEntry();
  const updateEntry = useUpdateEntry();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [filterChildId, setFilterChildId] = useState<string>("all");
  const [groupBy, setGroupBy] = useState<GroupBy>("day");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [calendarSelectedDay, setCalendarSelectedDay] = useState<Date | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; childId: number } | null>(null);
  const [editTarget, setEditTarget] = useState<Entry | null>(null);
  const [editTaskId, setEditTaskId] = useState<string>("");
  const [editNote, setEditNote] = useState<string>("");

  const invalidateAll = (childId: number) => {
    queryClient.invalidateQueries({ queryKey: getListEntriesQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListChildEntriesQueryKey(childId) });
    queryClient.invalidateQueries({ queryKey: getGetChildBalanceQueryKey(childId) });
  };

  const filteredEntries = useMemo(
    () => (entries || []).filter((e) => filterChildId === "all" || e.childId.toString() === filterChildId),
    [entries, filterChildId]
  );

  // List view: grouped
  const grouped = useMemo(() => {
    const groups: Record<string, Entry[]> = {};
    for (const entry of filteredEntries) {
      const key = getGroupKey(new Date(entry.createdAt), groupBy);
      if (!groups[key]) groups[key] = [];
      groups[key].push(entry as Entry);
    }
    return groups;
  }, [filteredEntries, groupBy]);

  // Chart data
  const chartData = useMemo(() => {
    const map: Record<string, { label: string; minutes: number }> = {};
    for (const entry of filteredEntries) {
      const d = new Date(entry.createdAt);
      let key: string;
      let label: string;
      if (groupBy === "year") { key = String(d.getFullYear()); label = key; }
      else if (groupBy === "month") { key = format(d, "yyyy-MM"); label = format(d, "MMM yy", { locale: hr }); }
      else { key = format(d, "yyyy-MM-dd"); label = format(d, "d.M.", { locale: hr }); }
      if (!map[key]) map[key] = { label, minutes: 0 };
      map[key].minutes += entry.minutes;
    }
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => v);
  }, [filteredEntries, groupBy]);

  // Calendar: entries by date string
  const entriesByDate = useMemo(() => {
    const map: Record<string, Entry[]> = {};
    for (const entry of filteredEntries) {
      const key = format(new Date(entry.createdAt), "yyyy-MM-dd");
      if (!map[key]) map[key] = [];
      map[key].push(entry as Entry);
    }
    return map;
  }, [filteredEntries]);

  // Build calendar grid
  const calendarDays = useMemo(() => {
    const first = startOfMonth(calendarMonth);
    const last = endOfMonth(calendarMonth);
    const start = startOfWeek(first, { weekStartsOn: 1 });
    const end = endOfWeek(last, { weekStartsOn: 1 });
    const days: Date[] = [];
    let cur = start;
    while (cur <= end) { days.push(new Date(cur)); cur = addDays(cur, 1); }
    return days;
  }, [calendarMonth]);

  const calendarDayEntries = calendarSelectedDay
    ? entriesByDate[format(calendarSelectedDay, "yyyy-MM-dd")] ?? []
    : [];

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    deleteEntry.mutate({ id: deleteTarget.id }, {
      onSuccess: () => {
        invalidateAll(deleteTarget.childId);
        setDeleteTarget(null);
        toast({ title: "Zapis obrisan" });
      },
    });
  };

  const openEdit = (entry: Entry) => {
    setEditTarget(entry);
    setEditTaskId(entry.taskId.toString());
    setEditNote(entry.note ?? "");
  };

  const handleEditSave = () => {
    if (!editTarget) return;
    updateEntry.mutate(
      { id: editTarget.id, data: { taskId: editTaskId ? parseInt(editTaskId) : undefined, note: editNote || null } },
      {
        onSuccess: () => {
          invalidateAll(editTarget.childId);
          setEditTarget(null);
          toast({ title: "Zapis ažuriran" });
        },
      }
    );
  };

  if (entriesLoading || childrenLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-1/3" />
        <div className="flex gap-3"><Skeleton className="h-10 w-48" /><Skeleton className="h-10 w-56" /></div>
        <div className="space-y-3">{[1,2,3,4].map(i => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}</div>
      </div>
    );
  }

  const EntryActions = ({ entry }: { entry: Entry }) => (
    <div className="flex items-center gap-1 flex-shrink-0">
      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary rounded-lg" onClick={() => openEdit(entry)}>
        <Pencil className="w-4 h-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-lg" onClick={() => setDeleteTarget({ id: entry.id, childId: entry.childId })}>
        <Trash2 className="w-4 h-4" />
      </Button>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-4xl font-display font-extrabold tracking-tight">Povijest</h1>
        <p className="text-muted-foreground text-lg">Puni zapis svih promjena vremena.</p>
      </div>

      {/* Filters & view switcher */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <Select value={filterChildId} onValueChange={setFilterChildId}>
            <SelectTrigger className="h-10 rounded-xl font-bold bg-card border-2 w-44">
              <SelectValue placeholder="Sva djeca" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Sva djeca</SelectItem>
              {children?.map((c) => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* View mode */}
        <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
          {([["list", List, "Popis"], ["table", Table2, "Tablica"], ["calendar", Calendar, "Kalendar"], ["chart", BarChart2, "Graf"]] as const).map(([mode, Icon, label]) => (
            <Button key={mode} variant={viewMode === mode ? "default" : "ghost"} size="sm" className="rounded-lg font-bold gap-1.5 h-8"
              onClick={() => setViewMode(mode as ViewMode)}>
              <Icon className="w-4 h-4" /><span className="hidden sm:inline">{label}</span>
            </Button>
          ))}
        </div>

        {/* Group by — only for list and chart */}
        {(viewMode === "list" || viewMode === "chart") && (
          <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
            {([["day", CalendarDays, "Dan"], ["month", Calendar, "Mjesec"], ["year", CalendarRange, "Godina"]] as const).map(([g, Icon, label]) => (
              <Button key={g} variant={groupBy === g ? "default" : "ghost"} size="sm" className="rounded-lg font-bold gap-1.5 h-8"
                onClick={() => setGroupBy(g as GroupBy)}>
                <Icon className="w-4 h-4" /><span className="hidden sm:inline">{label}</span>
              </Button>
            ))}
          </div>
        )}

        {filteredEntries.length > 0 && (
          <span className="text-sm text-muted-foreground ml-auto">{filteredEntries.length} zapisa</span>
        )}
      </div>

      {filteredEntries.length === 0 && viewMode !== "calendar" ? (
        <Card className="rounded-3xl border-2 shadow-sm bg-card">
          <CardContent className="flex flex-col items-center justify-center p-16 text-center text-muted-foreground">
            <History className="w-12 h-12 mb-4 opacity-20" />
            <p className="text-lg">Nema pronađenih zapisa.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* LIST VIEW */}
          {viewMode === "list" && (
            <div className="space-y-6">
              {Object.entries(grouped).map(([groupLabel, groupEntries]) => {
                const groupTotal = groupEntries.reduce((s, e) => s + e.minutes, 0);
                return (
                  <div key={groupLabel} className="space-y-2">
                    <div className="flex items-center gap-3 px-1">
                      <h3 className="font-display font-bold text-lg capitalize">{groupLabel}</h3>
                      <div className="flex-1 h-px bg-border" />
                      <Badge className={`font-bold text-sm border-0 ${groupTotal >= 0 ? "bg-secondary/20 text-secondary" : "bg-destructive/20 text-destructive"}`}>
                        {groupTotal > 0 ? "+" : ""}{groupTotal} min
                      </Badge>
                    </div>
                    <Card className="rounded-3xl border-2 shadow-sm overflow-hidden bg-card">
                      <CardContent className="p-0">
                        <div className="divide-y divide-border">
                          {groupEntries.map((entry) => {
                            const date = new Date(entry.createdAt);
                            return (
                              <div key={entry.id} className="p-5 flex items-center justify-between hover:bg-muted/30 transition-colors group">
                                <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-6 min-w-0">
                                  <div className="w-24 flex-shrink-0 text-sm font-bold text-muted-foreground">
                                    {groupBy !== "day" && <span className="block">{format(date, "d.M.", { locale: hr })}</span>}
                                    <span className="font-normal">{format(date, "HH:mm")}</span>
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                                      <span className="font-bold text-base">{entry.childName}</span>
                                      <span className="text-muted-foreground opacity-60">•</span>
                                      <span className="font-semibold text-sm opacity-80">{entry.taskName}</span>
                                    </div>
                                    {entry.note && <p className="text-sm text-muted-foreground truncate">{entry.note}</p>}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <Badge className={`text-base px-3 py-1 font-bold border-0 ${entry.minutes >= 0 ? "bg-secondary/20 text-secondary" : "bg-destructive/20 text-destructive"}`}>
                                    {entry.minutes > 0 ? "+" : ""}{entry.minutes} min
                                  </Badge>
                                  <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                    <EntryActions entry={entry} />
                                  </div>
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

          {/* TABLE VIEW */}
          {viewMode === "table" && (
            <Card className="rounded-3xl border-2 shadow-sm overflow-hidden">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="text-left p-4 font-bold">Datum</th>
                        <th className="text-left p-4 font-bold">Dijete</th>
                        <th className="text-left p-4 font-bold">Zadatak</th>
                        <th className="text-right p-4 font-bold">Minute</th>
                        <th className="text-left p-4 font-bold">Bilješka</th>
                        <th className="p-4"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(filteredEntries as Entry[]).map((entry) => {
                        const date = new Date(entry.createdAt);
                        return (
                          <tr key={entry.id} className="hover:bg-muted/30 transition-colors group">
                            <td className="p-4 text-muted-foreground whitespace-nowrap">
                              {format(date, "d.M.yyyy.", { locale: hr })}<br />
                              <span className="text-xs">{format(date, "HH:mm")}</span>
                            </td>
                            <td className="p-4 font-bold">{entry.childName}</td>
                            <td className="p-4">{entry.taskName}</td>
                            <td className="p-4 text-right">
                              <Badge className={`font-bold border-0 ${entry.minutes >= 0 ? "bg-secondary/20 text-secondary" : "bg-destructive/20 text-destructive"}`}>
                                {entry.minutes > 0 ? "+" : ""}{entry.minutes}
                              </Badge>
                            </td>
                            <td className="p-4 text-muted-foreground max-w-[180px] truncate">{entry.note ?? "—"}</td>
                            <td className="p-4">
                              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                <EntryActions entry={entry} />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* CALENDAR VIEW */}
          {viewMode === "calendar" && (
            <div className="space-y-4">
              <Card className="rounded-3xl border-2 shadow-sm overflow-hidden">
                <CardContent className="p-4 md:p-6">
                  {/* Month nav */}
                  <div className="flex items-center justify-between mb-6">
                    <Button variant="outline" size="icon" className="rounded-xl" onClick={() => setCalendarMonth(subMonths(calendarMonth, 1))}>
                      <ChevronLeft className="w-5 h-5" />
                    </Button>
                    <h3 className="font-display font-bold text-xl capitalize">
                      {format(calendarMonth, "MMMM yyyy.", { locale: hr })}
                    </h3>
                    <Button variant="outline" size="icon" className="rounded-xl" onClick={() => setCalendarMonth(addMonths(calendarMonth, 1))}>
                      <ChevronRight className="w-5 h-5" />
                    </Button>
                  </div>

                  {/* Day headers */}
                  <div className="grid grid-cols-7 mb-2">
                    {["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"].map(d => (
                      <div key={d} className="text-center text-xs font-bold text-muted-foreground py-1">{d}</div>
                    ))}
                  </div>

                  {/* Calendar grid */}
                  <div className="grid grid-cols-7 gap-1">
                    {calendarDays.map((day, i) => {
                      const key = format(day, "yyyy-MM-dd");
                      const dayEntries = entriesByDate[key] ?? [];
                      const net = dayEntries.reduce((s, e) => s + e.minutes, 0);
                      const isCurrentMonth = isSameMonth(day, calendarMonth);
                      const isSelected = calendarSelectedDay && isSameDay(day, calendarSelectedDay);
                      const isToday = isSameDay(day, new Date());
                      return (
                        <button
                          key={i}
                          onClick={() => setCalendarSelectedDay(isSelected ? null : day)}
                          className={`aspect-square rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all text-sm font-bold p-1 ${
                            !isCurrentMonth ? "opacity-25" : ""
                          } ${isSelected ? "ring-2 ring-primary bg-primary/10" : "hover:bg-muted"} ${isToday ? "border-2 border-primary" : ""}`}
                        >
                          <span>{format(day, "d")}</span>
                          {dayEntries.length > 0 && (
                            <div className="flex gap-0.5 flex-wrap justify-center">
                              {dayEntries.slice(0, 3).map((_, ei) => (
                                <div key={ei} className={`w-1.5 h-1.5 rounded-full ${net >= 0 ? "bg-secondary" : "bg-destructive"}`} />
                              ))}
                              {dayEntries.length > 3 && <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* Selected day entries */}
              {calendarSelectedDay && (
                <div className="space-y-2">
                  <h3 className="font-display font-bold text-lg px-1 capitalize">
                    {format(calendarSelectedDay, "EEEE, d. MMMM yyyy.", { locale: hr })}
                    {calendarDayEntries.length > 0 && (
                      <span className="ml-3 text-base font-normal text-muted-foreground">{calendarDayEntries.length} zapisa</span>
                    )}
                  </h3>
                  {calendarDayEntries.length === 0 ? (
                    <Card className="rounded-2xl border-dashed">
                      <CardContent className="p-6 text-center text-muted-foreground">Nema aktivnosti ovaj dan.</CardContent>
                    </Card>
                  ) : (
                    <Card className="rounded-2xl border-2 overflow-hidden">
                      <CardContent className="p-0">
                        <div className="divide-y divide-border">
                          {calendarDayEntries.map(entry => (
                            <div key={entry.id} className="p-4 flex items-center justify-between hover:bg-muted/30 group">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold">{entry.childName}</span>
                                  <span className="text-muted-foreground">•</span>
                                  <span className="font-semibold text-sm">{entry.taskName}</span>
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(entry.createdAt), "HH:mm")}</p>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge className={`font-bold border-0 ${entry.minutes >= 0 ? "bg-secondary/20 text-secondary" : "bg-destructive/20 text-destructive"}`}>
                                  {entry.minutes > 0 ? "+" : ""}{entry.minutes} min
                                </Badge>
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                                  <EntryActions entry={entry} />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </div>
          )}

          {/* CHART VIEW */}
          {viewMode === "chart" && (
            <Card className="rounded-3xl border-2 shadow-sm">
              <CardContent className="p-6">
                {chartData.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                    <BarChart2 className="w-10 h-10 mb-3 opacity-20" />
                    <p>Nema podataka za prikaz.</p>
                  </div>
                ) : (
                  <>
                    <h3 className="font-display font-bold text-lg mb-6">Neto minute po {groupBy === "day" ? "danu" : groupBy === "month" ? "mjesecu" : "godini"}</h3>
                    <ResponsiveContainer width="100%" height={320}>
                      <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="label" tick={{ fontSize: 12, fontWeight: 600, fill: "hsl(var(--muted-foreground))" }} />
                        <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => `${v > 0 ? "+" : ""}${v}`} />
                        <Tooltip
                          contentStyle={{ borderRadius: "12px", border: "2px solid hsl(var(--border))", background: "hsl(var(--card))", color: "hsl(var(--foreground))" }}
                          formatter={(v: number) => [`${v > 0 ? "+" : ""}${v} min`, "Neto"]}
                        />
                        <Bar dataKey="minutes" radius={[6, 6, 0, 0]}>
                          {chartData.map((entry, i) => (
                            <Cell key={i} fill={entry.minutes >= 0 ? "hsl(var(--secondary))" : "hsl(var(--destructive))"} fillOpacity={0.85} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                    <div className="flex gap-4 mt-4 justify-center text-sm">
                      <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-secondary" /><span className="text-muted-foreground">Pozitivno (zarada)</span></div>
                      <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-destructive" /><span className="text-muted-foreground">Negativno (kazna)</span></div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Izbriši zapis?"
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
              <div className="space-y-1">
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
                <Input value={editNote} onChange={(e) => setEditNote(e.target.value)} placeholder="npr. super se potrudila!" className="h-11 rounded-xl" />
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
