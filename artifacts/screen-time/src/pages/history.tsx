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
import { History, Filter, Trash2, Calendar, BarChart2, ChevronLeft, ChevronRight, Pencil, Table2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from "recharts";
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addDays, addMonths, subMonths, isSameMonth, isSameDay, format,
} from "date-fns";
import { hr } from "date-fns/locale";

type GroupBy = "day" | "month" | "year";
type ViewMode = "table" | "calendar" | "chart";
type TimePeriod = "all" | "week" | "month" | "year";
type ChartMode = "task" | "date";

const MONTHS_HR = [
  "Siječanj", "Veljača", "Ožujak", "Travanj", "Svibanj", "Lipanj",
  "Srpanj", "Kolovoz", "Rujan", "Listopad", "Studeni", "Prosinac",
];

function formatMonthYear(date: Date): string {
  return `${MONTHS_HR[date.getMonth()]} ${date.getFullYear()}.`;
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
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [calendarMonth, setCalendarMonth] = useState(new Date());
  const [calendarSelectedDay, setCalendarSelectedDay] = useState<Date | null>(null);
  const [chartMode, setChartMode] = useState<ChartMode>("task");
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

  const filteredEntries = useMemo(() => {
    let result = (entries || []).filter(
      (e) => filterChildId === "all" || e.childId.toString() === filterChildId
    );
    if (timePeriod !== "all") {
      const now = new Date();
      let cutoff: Date;
      if (timePeriod === "week") {
        cutoff = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      } else if (timePeriod === "month") {
        cutoff = new Date(now.getFullYear(), now.getMonth(), 1);
      } else {
        cutoff = new Date(now.getFullYear(), 0, 1);
      }
      result = result.filter((e) => new Date(e.createdAt) >= cutoff);
    }
    return result;
  }, [entries, filterChildId, timePeriod]);

  // Chart data — grouped by task name + summary rows
  const chartData = useMemo(() => {
    const map: Record<string, { task: string; ukupno: number; puta: number; isPositive: boolean; isSummary?: boolean }> = {};
    for (const entry of filteredEntries) {
      if (!map[entry.taskName]) {
        map[entry.taskName] = { task: entry.taskName, ukupno: 0, puta: 0, isPositive: entry.minutes > 0 };
      }
      map[entry.taskName].ukupno += Math.abs(entry.minutes);
      map[entry.taskName].puta += 1;
    }
    const taskItems = Object.values(map).sort((a, b) => {
      if (a.isPositive !== b.isPositive) return b.isPositive ? 1 : -1;
      return b.ukupno - a.ukupno;
    });
    const totalEarned = taskItems.filter((t) => t.isPositive).reduce((s, t) => s + t.ukupno, 0);
    const totalLost = taskItems.filter((t) => !t.isPositive).reduce((s, t) => s + t.ukupno, 0);
    const earnedCount = taskItems.filter((t) => t.isPositive).reduce((s, t) => s + t.puta, 0);
    const lostCount = taskItems.filter((t) => !t.isPositive).reduce((s, t) => s + t.puta, 0);
    const summaries = [];
    if (totalEarned > 0) summaries.push({ task: "★ Nagrade ukupno", ukupno: totalEarned, puta: earnedCount, isPositive: true, isSummary: true });
    if (totalLost > 0) summaries.push({ task: "★ Kazne ukupno", ukupno: totalLost, puta: lostCount, isPositive: false, isSummary: true });
    return [...summaries, ...taskItems];
  }, [filteredEntries]);

  // Chart data — grouped by date
  const chartDataByDate = useMemo(() => {
    const map: Record<string, { dateKey: string; displayDate: string; earned: number; lost: number; net: number }> = {};
    for (const entry of filteredEntries) {
      const dateKey = format(new Date(entry.createdAt), "yyyy-MM-dd");
      const displayDate = format(new Date(entry.createdAt), "dd.MM.");
      if (!map[dateKey]) map[dateKey] = { dateKey, displayDate, earned: 0, lost: 0, net: 0 };
      if (entry.minutes > 0) map[dateKey].earned += entry.minutes;
      else map[dateKey].lost += Math.abs(entry.minutes);
      map[dateKey].net += entry.minutes;
    }
    return Object.values(map).sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [filteredEntries]);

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

  // Build calendar grid (Mon–Sun)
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
      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary rounded-lg"
        onClick={() => openEdit(entry)}>
        <Pencil className="w-4 h-4" />
      </Button>
      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive rounded-lg"
        onClick={() => setDeleteTarget({ id: entry.id, childId: entry.childId })}>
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
            <SelectTrigger className="h-10 rounded-xl font-bold bg-card border-2 w-40">
              <SelectValue placeholder="Sva djeca" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Sva djeca</SelectItem>
              {children?.map((c) => <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Period filter */}
        <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
          {([
            ["all", "Sve"],
            ["week", "Tjedan"],
            ["month", "Mjesec"],
            ["year", "Godina"],
          ] as const).map(([period, label]) => (
            <Button key={period} variant={timePeriod === period ? "default" : "ghost"} size="sm"
              className="rounded-lg font-bold h-8 px-3 text-xs"
              onClick={() => setTimePeriod(period)}>
              {label}
            </Button>
          ))}
        </div>

        {/* View mode */}
        <div className="flex items-center gap-1 bg-muted rounded-xl p-1 ml-auto">
          {([
            ["table", Table2, "Tablica"],
            ["calendar", Calendar, "Kalendar"],
            ["chart", BarChart2, "Graf"],
          ] as const).map(([mode, Icon, label]) => (
            <Button key={mode} variant={viewMode === mode ? "default" : "ghost"} size="sm"
              className="rounded-lg font-bold gap-1.5 h-8"
              onClick={() => setViewMode(mode as ViewMode)}>
              <Icon className="w-4 h-4" />
              <span className="hidden sm:inline">{label}</span>
            </Button>
          ))}
        </div>

        {filteredEntries.length > 0 && (
          <span className="text-sm text-muted-foreground">{filteredEntries.length} zapisa</span>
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
                        <th className="text-left p-4 font-bold hidden md:table-cell">Bilješka</th>
                        <th className="p-4"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {(filteredEntries as Entry[]).map((entry) => {
                        const date = new Date(entry.createdAt);
                        return (
                          <tr key={entry.id} className="hover:bg-muted/30 transition-colors group">
                            <td className="p-4 text-muted-foreground whitespace-nowrap">
                              <span className="font-semibold">{format(date, "d.M.yyyy.", { locale: hr })}</span>
                              <br />
                              <span className="text-xs">{format(date, "HH:mm")}</span>
                            </td>
                            <td className="p-4 font-bold">{entry.childName}</td>
                            <td className="p-4">{entry.taskName}</td>
                            <td className="p-4 text-right">
                              <Badge className={`font-bold border-0 ${entry.minutes >= 0 ? "bg-secondary/20 text-secondary" : "bg-destructive/20 text-destructive"}`}>
                                {entry.minutes > 0 ? "+" : ""}{entry.minutes}
                              </Badge>
                            </td>
                            <td className="p-4 text-muted-foreground max-w-[180px] truncate hidden md:table-cell">
                              {entry.note ?? "—"}
                            </td>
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
                    <Button variant="outline" size="icon" className="rounded-xl"
                      onClick={() => { setCalendarMonth(subMonths(calendarMonth, 1)); setCalendarSelectedDay(null); }}>
                      <ChevronLeft className="w-5 h-5" />
                    </Button>
                    <h3 className="font-display font-bold text-xl">
                      {formatMonthYear(calendarMonth)}
                    </h3>
                    <Button variant="outline" size="icon" className="rounded-xl"
                      onClick={() => { setCalendarMonth(addMonths(calendarMonth, 1)); setCalendarSelectedDay(null); }}>
                      <ChevronRight className="w-5 h-5" />
                    </Button>
                  </div>

                  {/* Day headers */}
                  <div className="grid grid-cols-7 mb-2">
                    {["Pon", "Uto", "Sri", "Čet", "Pet", "Sub", "Ned"].map((d) => (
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
                      const isSelected = calendarSelectedDay ? isSameDay(day, calendarSelectedDay) : false;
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
                  <h3 className="font-display font-bold text-lg px-1">
                    {format(calendarSelectedDay, "EEEE, d.", { locale: hr })} {MONTHS_HR[calendarSelectedDay.getMonth()]} {calendarSelectedDay.getFullYear()}.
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
                          {calendarDayEntries.map((entry) => (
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
                {/* Chart mode toggle */}
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-display font-bold text-lg">
                    {chartMode === "task" ? "Minute po zadatku" : "Minute po datumu"}
                  </h3>
                  <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
                    <Button
                      variant={chartMode === "task" ? "default" : "ghost"}
                      size="sm"
                      className="rounded-lg font-bold h-8 px-3 text-xs"
                      onClick={() => setChartMode("task")}
                    >
                      Po zadatku
                    </Button>
                    <Button
                      variant={chartMode === "date" ? "default" : "ghost"}
                      size="sm"
                      className="rounded-lg font-bold h-8 px-3 text-xs"
                      onClick={() => setChartMode("date")}
                    >
                      Po datumu
                    </Button>
                  </div>
                </div>

                {/* By-task chart */}
                {chartMode === "task" && (
                  chartData.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                      <BarChart2 className="w-10 h-10 mb-3 opacity-20" />
                      <p>Nema podataka za prikaz.</p>
                    </div>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height={Math.max(280, chartData.length * 48)}>
                        <BarChart
                          data={chartData}
                          layout="vertical"
                          margin={{ top: 5, right: 60, left: 8, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                          <XAxis
                            type="number"
                            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                            tickFormatter={(v) => `${v} min`}
                          />
                          <YAxis
                            type="category"
                            dataKey="task"
                            width={148}
                            tick={({ y, payload }: { y: number; payload: { value: string } }) => (
                              <text x={0} y={y} dy={4} textAnchor="start" fontSize={12}
                                fontWeight={payload.value.startsWith("★") ? 700 : 600}
                                fill={payload.value.startsWith("★") ? "hsl(var(--foreground))" : "hsl(var(--muted-foreground))"}
                              >
                                {payload.value}
                              </text>
                            )}
                          />
                          <Tooltip
                            contentStyle={{ borderRadius: "12px", border: "2px solid hsl(var(--border))", background: "hsl(var(--card))", color: "hsl(var(--foreground))" }}
                            formatter={(v: number, _: string, props: { payload?: { puta?: number; isPositive?: boolean } }) => [
                              `${props.payload?.isPositive ? "+" : "-"}${v} min (${props.payload?.puta ?? 0}×)`,
                              "Ukupno",
                            ]}
                          />
                          <Bar dataKey="ukupno" radius={[0, 6, 6, 0]}>
                            {chartData.map((entry, i) => (
                              <Cell
                                key={i}
                                fill={entry.isPositive ? "hsl(var(--secondary))" : "hsl(var(--destructive))"}
                                fillOpacity={entry.isSummary ? 1 : 0.65}
                                stroke={entry.isSummary ? (entry.isPositive ? "hsl(var(--secondary))" : "hsl(var(--destructive))") : "none"}
                                strokeWidth={entry.isSummary ? 2 : 0}
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                      <div className="flex gap-4 mt-4 justify-center text-sm">
                        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-secondary" /><span className="text-muted-foreground">Nagrade (zarada)</span></div>
                        <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-destructive" /><span className="text-muted-foreground">Kazne (oduzeto)</span></div>
                      </div>
                    </>
                  )
                )}

                {/* By-date chart */}
                {chartMode === "date" && (
                  chartDataByDate.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-48 text-muted-foreground">
                      <BarChart2 className="w-10 h-10 mb-3 opacity-20" />
                      <p>Nema podataka za prikaz.</p>
                    </div>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height={Math.max(260, chartDataByDate.length * 52)}>
                        <BarChart
                          data={chartDataByDate}
                          margin={{ top: 5, right: 20, left: 0, bottom: 8 }}
                          barCategoryGap="30%"
                          barGap={2}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis
                            dataKey="displayDate"
                            tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))", fontWeight: 600 }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                            tickFormatter={(v) => `${v}m`}
                            axisLine={false}
                            tickLine={false}
                            width={36}
                          />
                          <Tooltip
                            contentStyle={{ borderRadius: "12px", border: "2px solid hsl(var(--border))", background: "hsl(var(--card))", color: "hsl(var(--foreground))" }}
                            formatter={(v: number, name: string) => [
                              `${v} min`,
                              name === "earned" ? "Zarada" : "Oduzeto",
                            ]}
                            labelFormatter={(label) => `Datum: ${label}`}
                          />
                          <Legend
                            formatter={(value) => value === "earned" ? "Zarada" : "Oduzeto"}
                            wrapperStyle={{ fontSize: "12px", paddingTop: "12px" }}
                          />
                          <Bar dataKey="earned" name="earned" fill="hsl(var(--secondary))" fillOpacity={0.85} radius={[4, 4, 0, 0]} />
                          <Bar dataKey="lost" name="lost" fill="hsl(var(--destructive))" fillOpacity={0.75} radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </>
                  )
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
        description="Sigurno želiš izbrisati ovaj zapis? Podaci djeteta će se automatski ažurirati."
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
                <Input value={editNote} onChange={(e) => setEditNote(e.target.value)}
                  placeholder="" className="h-11 rounded-xl" />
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
