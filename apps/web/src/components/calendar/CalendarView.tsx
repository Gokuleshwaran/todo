'use client';

import { useMemo, useState } from 'react';
import type { Task } from '@todo/shared';
import { DeleteTaskDialog } from '@/components/tasks/DeleteTaskDialog';
import { QuickAddDialog } from '@/components/tasks/QuickAddDialog';
import { TaskDetailDialog } from '@/components/tasks/TaskDetailDialog';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useProjects } from '@/hooks/useProjects';
import { useTasks, type TaskListParams } from '@/hooks/useTasks';
import { monthGrid, monthTitle, shiftMonth, tasksByDay } from '@/lib/calendar';
import { DayTasksDialog } from './DayTasksDialog';
import { MonthGrid } from './MonthGrid';
import { INBOX_COLOR, TaskChip } from './TaskChip';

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

  const weeks = useMemo(() => (current ? monthGrid(current) : []), [current]);
  const days = weeks.flat();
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
            aria-label="Previous month"
            onClick={() => setAnchor(shiftMonth(current, -1))}
          >
            <span aria-hidden="true">←</span>
          </button>
          <button type="button" className={navButtonClass} onClick={() => setAnchor(null)}>
            Today
          </button>
          <button
            type="button"
            className={navButtonClass}
            aria-label="Next month"
            onClick={() => setAnchor(shiftMonth(current, 1))}
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
        <p aria-live="polite" className="text-sm font-medium">
          {monthTitle(current)}
        </p>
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
          No tasks are due in this period. Click a day to add one.
        </p>
      )}

      <div className="overflow-x-auto">
        <MonthGrid
          weeks={weeks}
          month={current}
          today={today}
          tasksByDay={byDay}
          renderTask={renderTask}
          onAdd={setAddDate}
          onShowAll={setDayDialog}
        />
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
