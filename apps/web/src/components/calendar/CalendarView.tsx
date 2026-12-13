'use client';

import { useMemo, useState } from 'react';
import type { Task } from '@todo/shared';
import { DeleteTaskDialog } from '@/components/tasks/DeleteTaskDialog';
import { QuickAddDialog } from '@/components/tasks/QuickAddDialog';
import { TaskDetailDialog } from '@/components/tasks/TaskDetailDialog';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useProjects } from '@/hooks/useProjects';
import { useTasks, type TaskListParams } from '@/hooks/useTasks';
import { useStoredValue } from '@/hooks/useStoredValue';
import {
  monthGrid,
  monthTitle,
  shiftDays,
  shiftMonth,
  tasksByDay,
  weekDays,
  weekTitle,
} from '@/lib/calendar';
import { DayTasksDialog } from './DayTasksDialog';
import { MonthGrid } from './MonthGrid';
import { INBOX_COLOR, TaskChip } from './TaskChip';
import { WeekGrid } from './WeekGrid';

const navButtonClass =
  'rounded-md border border-foreground/20 px-3 py-1.5 text-sm hover:bg-foreground/5';

/** The calendar: tasks on their due dates. */
export function CalendarView() {
  const today = useLocalToday();
  // The day the view is built around; today until the user navigates.
  const [anchor, setAnchor] = useState<string | null>(null);
  const current = anchor ?? today;

  const [openId, setOpenId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [dayDialog, setDayDialog] = useState<string | null>(null);
  const [addDate, setAddDate] = useState<string | null>(null);

  // Month or week; remembered in this browser.
  const [storedMode, setMode] = useStoredValue('calendar-view', 'month');
  const mode = storedMode === 'week' ? 'week' : 'month';
  const period = mode === 'week' ? 'week' : 'month';

  const weeks = useMemo(() => (current ? monthGrid(current) : []), [current]);
  const week = useMemo(() => (current ? weekDays(current) : []), [current]);
  const days = mode === 'week' ? week : weeks.flat();
  const list: TaskListParams = { view: 'calendar', from: days[0], to: days.at(-1) };
  const tasks = useTasks(list, { enabled: days.length > 0 });
  const projects = useProjects();

  const byDay = useMemo(() => tasksByDay(tasks.data ?? []), [tasks.data]);
  const colors = useMemo(
    () => new Map((projects.data ?? []).map((project) => [project.id, project.color])),
    [projects.data],
  );

  function renderTask(task: Task) {
    return (
      <TaskChip
        task={task}
        color={(task.project_id && colors.get(task.project_id)) || INBOX_COLOR}
        showTime={mode === 'week'}
        onOpen={() => {
          setDayDialog(null);
          setOpenId(task.id);
        }}
      />
    );
  }

  if (!today || !current) {
    return (
      <p role="status" className="py-4 text-sm opacity-70">
        Loading the calendar…
      </p>
    );
  }

  /** The day the view moves to: a week or a month away. */
  const step = (direction: 1 | -1) =>
    mode === 'week' ? shiftDays(current, direction * 7) : shiftMonth(current, direction);

  const openTask = tasks.data?.find((task) => task.id === openId);
  const deleteTarget = tasks.data?.find((task) => task.id === deleteId);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Calendar</h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={navButtonClass}
            aria-label={`Previous ${period}`}
            onClick={() => setAnchor(step(-1))}
          >
            <span aria-hidden="true">←</span>
          </button>
          <button type="button" className={navButtonClass} onClick={() => setAnchor(null)}>
            Today
          </button>
          <button
            type="button"
            className={navButtonClass}
            aria-label={`Next ${period}`}
            onClick={() => setAnchor(step(1))}
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
        <p aria-live="polite" className="text-sm font-medium">
          {mode === 'week' ? weekTitle(current) : monthTitle(current)}
        </p>
        <div role="group" aria-label="Calendar view" className="ml-auto flex">
          {(['month', 'week'] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={mode === option}
              onClick={() => setMode(option)}
              className={
                'border border-foreground/20 px-3 py-1.5 text-sm first:rounded-l-md last:rounded-r-md last:border-l-0 ' +
                (mode === option ? 'bg-foreground text-background' : 'hover:bg-foreground/5')
              }
            >
              {option === 'month' ? 'Month' : 'Week'}
            </button>
          ))}
        </div>
        {tasks.isFetching && (
          <span role="status" className="text-xs opacity-60">
            Loading…
          </span>
        )}
      </div>

      {tasks.isError && (
        <div role="alert" className="flex items-center gap-3 text-sm text-red-600">
          <span>Could not load the tasks for this period.</span>
          <button type="button" onClick={() => void tasks.refetch()} className="underline">
            Try again
          </button>
        </div>
      )}

      {tasks.data?.length === 0 && (
        <p className="text-sm opacity-70">
          No tasks are due in this period.{' '}
          {mode === 'week' ? 'Use the input under a day to add one.' : 'Click a day to add one.'}
        </p>
      )}

      <div className="overflow-x-auto">
        {mode === 'week' ? (
          <WeekGrid
            days={week}
            today={today}
            tasksByDay={byDay}
            list={list}
            renderTask={renderTask}
          />
        ) : (
          <MonthGrid
            weeks={weeks}
            month={current}
            today={today}
            tasksByDay={byDay}
            renderTask={renderTask}
            onAdd={setAddDate}
            onShowAll={setDayDialog}
          />
        )}
      </div>

      {dayDialog && (
        <DayTasksDialog
          key={dayDialog}
          date={dayDialog}
          tasks={byDay.get(dayDialog) ?? []}
          list={list}
          renderTask={renderTask}
          onClose={() => setDayDialog(null)}
        />
      )}
      {addDate && (
        <QuickAddDialog
          key={addDate}
          defaultDueDate={addDate}
          list={list}
          onClose={() => setAddDate(null)}
        />
      )}
      {openTask && (
        <TaskDetailDialog
          key={openTask.id}
          task={openTask}
          onClose={() => setOpenId(null)}
          onDelete={() => setDeleteId(openTask.id)}
        />
      )}
      {deleteTarget && (
        <DeleteTaskDialog
          key={deleteTarget.id}
          task={deleteTarget}
          onClose={() => setDeleteId(null)}
        />
      )}
    </div>
  );
}
