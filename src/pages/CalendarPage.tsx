import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CalendarEventType } from '../types/models';
import { formatFullDate, getTodayISO, isOverdue, parseISODate, toISODate } from '../utils/format';
import {
  inputClass,
  Modal,
  primaryBtnClass,
  secondaryBtnClass,
  selectClass,
} from '../components/ui/Primitives';

interface CalendarEntry {
  id: string;
  kind: 'task' | 'project' | 'meeting' | 'milestone';
  title: string;
  date: string;
  time?: string;
  subtitle?: string;
  overdue?: boolean;
  refId: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const CalendarPage: React.FC = () => {
  const {
    workspaceTasks,
    workspaceProjects,
    workspaceEvents,
    setSelectedTaskId,
    createCalendarEvent,
    deleteCalendarEvent,
  } = useApp();
  const navigate = useNavigate();

  const todayISO = getTodayISO();
  const [cursor, setCursor] = useState<Date>(() => parseISODate(todayISO));
  const [view, setView] = useState<'month' | 'week'>('month');
  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [kindFilter, setKindFilter] = useState<'all' | CalendarEntry['kind']>('all');
  const [addOpen, setAddOpen] = useState(false);

  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState<CalendarEventType>('meeting');
  const [evDate, setEvDate] = useState(todayISO);
  const [evTime, setEvTime] = useState('10:00');
  const [evProjectId, setEvProjectId] = useState('');
  const [evDesc, setEvDesc] = useState('');

  const allEntries = useMemo<CalendarEntry[]>(() => {
    const items: CalendarEntry[] = [];
    workspaceTasks.forEach((t) => {
      if (!t.dueDate) return;
      items.push({
        id: `task_${t.id}`,
        kind: 'task',
        title: `${t.key} ${t.title}`,
        date: t.dueDate,
        subtitle: `Task · ${t.status}`,
        overdue: isOverdue(t.dueDate, t.status),
        refId: t.id,
      });
    });
    workspaceProjects.forEach((p) => {
      if (!p.deadline) return;
      items.push({
        id: `proj_${p.id}`,
        kind: 'project',
        title: `${p.name} deadline`,
        date: p.deadline,
        subtitle: `Project · ${p.status}`,
        overdue: isOverdue(p.deadline, p.status),
        refId: p.id,
      });
    });
    workspaceEvents.forEach((e) => {
      items.push({
        id: `ev_${e.id}`,
        kind: e.type,
        title: e.title,
        date: e.date,
        time: e.time,
        subtitle: e.type === 'milestone' ? 'Milestone' : e.time ? `Meeting · ${e.time}` : 'Meeting',
        refId: e.id,
      });
    });
    return kindFilter === 'all' ? items : items.filter((i) => i.kind === kindFilter);
  }, [workspaceTasks, workspaceProjects, workspaceEvents, kindFilter]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    allEntries.forEach((entry) => {
      const list = map.get(entry.date) || [];
      list.push(entry);
      map.set(entry.date, list);
    });
    return map;
  }, [allEntries]);

  const days = useMemo(() => {
    const result: Array<{ date: Date; iso: string; inMonth: boolean }> = [];
    if (view === 'month') {
      const year = cursor.getFullYear();
      const month = cursor.getMonth();
      const firstOfMonth = new Date(year, month, 1);
      const start = new Date(year, month, 1 - firstOfMonth.getDay());
      for (let i = 0; i < 42; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        result.push({ date: d, iso: toISODate(d), inMonth: d.getMonth() === month });
      }
    } else {
      const start = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - cursor.getDay());
      for (let i = 0; i < 7; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        result.push({ date: d, iso: toISODate(d), inMonth: true });
      }
    }
    return result;
  }, [cursor, view]);

  const headerLabel = useMemo(() => {
    if (view === 'month') {
      return cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }
    const start = days[0]?.date;
    const end = days[6]?.date;
    if (!start || !end) return '';
    return `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
  }, [cursor, view, days]);

  const shiftPeriod = (dir: -1 | 1) => {
    if (view === 'month') {
      setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + dir, 1));
    } else {
      setCursor(new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + dir * 7));
    }
  };

  const entryTone = (entry: CalendarEntry) => {
    if (entry.overdue) return 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300';
    switch (entry.kind) {
      case 'task':
        return 'bg-slate-100 text-slate-800 hover:bg-slate-200/80 dark:bg-slate-800 dark:text-slate-200';
      case 'project':
        return 'bg-amber-50 text-amber-800 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300';
      case 'meeting':
        return 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:text-indigo-300';
      case 'milestone':
        return 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300';
    }
  };

  const handleEntryClick = (entry: CalendarEntry) => {
    if (entry.kind === 'task') setSelectedTaskId(entry.refId);
    else if (entry.kind === 'project') navigate(`/projects/${entry.refId}`);
    else setSelectedDate(entry.date);
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim()) return;
    createCalendarEvent({
      title: evTitle.trim(),
      description: evDesc.trim(),
      date: evDate,
      time: evType === 'meeting' ? evTime : undefined,
      type: evType,
      projectId: evProjectId || undefined,
      attendeeIds: [],
    });
    setEvTitle('');
    setEvDesc('');
    setAddOpen(false);
  };

  const selectedEntries = entriesByDate.get(selectedDate) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Task deadlines, project targets, team meetings, and release milestones.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEvDate(selectedDate);
            setAddOpen(true);
          }}
          className={primaryBtnClass}
        >
          <Plus className="h-4 w-4" />
          Add Event
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111622]">
            <button
              type="button"
              onClick={() => shiftPeriod(-1)}
              aria-label="Previous period"
              className="p-2 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCursor(parseISODate(todayISO));
                setSelectedDate(todayISO);
              }}
              className="border-x border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftPeriod(1)}
              aria-label="Next period"
              className="p-2 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <h2 className="font-display ml-2 text-base font-semibold text-slate-900 tabular-nums dark:text-white">
            {headerLabel}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={kindFilter}
            aria-label="Filter calendar items"
            onChange={(e) => setKindFilter(e.target.value as typeof kindFilter)}
            className={`${selectClass} py-1.5 text-xs`}
          >
            <option value="all">All items</option>
            <option value="task">Tasks</option>
            <option value="project">Project deadlines</option>
            <option value="meeting">Meetings</option>
            <option value="milestone">Milestones</option>
          </select>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-slate-800 dark:bg-slate-900">
            {(['month', 'week'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setView(m)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                  view === m
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main grid + Selected day agenda */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-4">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-3 dark:border-slate-800 dark:bg-[#111622]">
          <div className="grid grid-cols-7 border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {WEEKDAYS.map((day) => (
              <div key={day} className="px-3 py-2.5 text-center sm:text-left">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100 dark:divide-slate-800/80">
            {days.map((d) => {
              const items = entriesByDate.get(d.iso) || [];
              const isToday = d.iso === todayISO;
              const isSelected = d.iso === selectedDate;
              return (
                <div
                  key={d.iso}
                  onClick={() => setSelectedDate(d.iso)}
                  className={`cursor-pointer p-2 transition-colors ${
                    view === 'month' ? 'min-h-[104px]' : 'min-h-[260px]'
                  } ${
                    isSelected
                      ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                      : 'hover:bg-slate-50/70 dark:hover:bg-slate-800/30'
                  } ${!d.inMonth ? 'bg-slate-50/40 text-slate-400 dark:bg-slate-950/30' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums ${
                        isToday
                          ? 'bg-indigo-600 font-semibold text-white dark:bg-indigo-500'
                          : d.inMonth
                          ? 'font-medium text-slate-700 dark:text-slate-200'
                          : 'text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      {d.date.getDate()}
                    </span>
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {items.slice(0, view === 'month' ? 3 : 8).map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEntryClick(entry);
                        }}
                        className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium transition-colors ${entryTone(
                          entry
                        )}`}
                      >
                        {entry.title}
                      </button>
                    ))}
                    {view === 'month' && items.length > 3 && (
                      <p className="px-1 text-[10px] text-slate-400 tabular-nums">
                        +{items.length - 3} more
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Agenda side panel */}
        <aside className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111622]">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {formatFullDate(selectedDate)}
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {selectedEntries.length} {selectedEntries.length === 1 ? 'item' : 'items'} scheduled
          </p>

          {selectedEntries.length === 0 ? (
            <p className="mt-8 text-center text-xs text-slate-400 dark:text-slate-500">
              Nothing scheduled for this day.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
              {selectedEntries.map((entry) => (
                <li key={entry.id} className="flex items-start justify-between gap-2 py-3">
                  <button
                    type="button"
                    onClick={() => handleEntryClick(entry)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="text-sm font-medium text-slate-900 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-400">
                      {entry.title}
                    </p>
                    <p
                      className={`mt-0.5 text-xs ${
                        entry.overdue
                          ? 'font-medium text-red-600 dark:text-red-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {entry.subtitle}
                      {entry.overdue ? ' · Overdue' : ''}
                    </p>
                  </button>
                  {(entry.kind === 'meeting' || entry.kind === 'milestone') && (
                    <button
                      type="button"
                      onClick={() => deleteCalendarEvent(entry.refId)}
                      aria-label={`Delete ${entry.title}`}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}

          {/* Subtle legend */}
          <div className="mt-6 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <p className="flex flex-wrap gap-x-3 gap-y-1.5">
              <span>Slate: Tasks</span>
              <span className="text-amber-700 dark:text-amber-400">Amber: Deadlines</span>
              <span className="text-indigo-700 dark:text-indigo-400">Indigo: Meetings</span>
              <span className="text-emerald-700 dark:text-emerald-400">Green: Milestones</span>
            </p>
          </div>
        </aside>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Schedule Event"
        subtitle="Add a team meeting or project milestone to the workspace calendar."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateEvent} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Title
            </label>
            <input
              type="text"
              required
              autoFocus
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="e.g., Sprint Retrospective"
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Type
              </label>
              <select
                value={evType}
                onChange={(e) => setEvType(e.target.value as CalendarEventType)}
                className={`${selectClass} w-full`}
              >
                <option value="meeting">Meeting</option>
                <option value="milestone">Milestone</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Date
              </label>
              <input
                type="date"
                required
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>
          {evType === 'meeting' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Time
              </label>
              <input
                type="time"
                value={evTime}
                onChange={(e) => setEvTime(e.target.value)}
                className={inputClass}
              />
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Project (optional)
            </label>
            <select
              value={evProjectId}
              onChange={(e) => setEvProjectId(e.target.value)}
              className={`${selectClass} w-full`}
            >
              <option value="">Workspace-wide</option>
              {workspaceProjects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Notes
            </label>
            <textarea
              rows={2}
              value={evDesc}
              onChange={(e) => setEvDesc(e.target.value)}
              placeholder="Agenda or goals..."
              className={inputClass}
            />
          </div>
          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button type="button" onClick={() => setAddOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Save Event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
