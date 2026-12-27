'use client';

import { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import type { Task } from '@todo/shared';
import { DeleteTaskDialog } from '@/components/tasks/DeleteTaskDialog';
import { QuickAddDialog } from '@/components/tasks/QuickAddDialog';
import { TaskDetailDialog } from '@/components/tasks/TaskDetailDialog';
import { useLocalToday } from '@/hooks/useLocalToday';
import { useProjects } from '@/hooks/useProjects';
import { useTasks, useUpdateTask, type TaskListParams } from '@/hooks/useTasks';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadingState } from '@/components/ui/LoadingState';
import { useToast } from '@/components/ui/ToastProvider';
import { dayHeading } from '@/lib/dates';
import { useMediaQuery } from '@/hooks/useMediaQuery';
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
import { DraggableChip } from './DraggableChip';
import { MonthGrid } from './MonthGrid';
import { SelectedDayList } from './SelectedDayList';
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
  // Small screens: the month grid shows dots, and the picked day is listed under it.
  const compact = !useMediaQuery('(min-width: 768px)');
  const [pickedDay, setPickedDay] = useState<string | null>(null);

  // Month or week; remembered in this browser.
  const [storedMode, setMode] = useStoredValue('calendar-view', 'month');
  const mode = storedMode === 'week' ? 'week' : 'month';
  const period = mode === 'week' ? 'week' : 'month';

  const weeks = useMemo(() => (current ? monthGrid(current) : []), [current]);
  const week = useMemo(() => (current ? weekDays(current) : []), [current]);
  const days = mode === 'week' ? week : weeks.flat();
  const list: TaskListParams = { view: 'calendar', from: days[0], to: days.at(-1) };
  // The picked day while it is on screen; otherwise today, when the month shown has it.
  const fallbackDay = today && days.includes(today) ? today : null;
  const selectedDay = pickedDay && days.includes(pickedDay) ? pickedDay : fallbackDay;
  const tasks = useTasks(list, { enabled: days.length > 0 });
  const projects = useProjects();
  const updateTask = useUpdateTask();
  const toast = useToast();
  const [dragId, setDragId] = useState<string | null>(null);
  // A small distance before a drag starts keeps clicks on a task working.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const byDay = useMemo(() => tasksByDay(tasks.data ?? []), [tasks.data]);
  const colors = useMemo(
    () => new Map((projects.data ?? []).map((project) => [project.id, project.color])),
    [projects.data],
  );

  const colorOf = (task: Task) => (task.project_id && colors.get(task.project_id)) || INBOX_COLOR;

  // ISO dates compare correctly as strings.
  const isOverdue = (task: Task) =>
    task.status !== 'done' && today !== null && task.due_date !== null && task.due_date < today;

  /** A task in the grid: it can be dragged to another day. */
  function renderTask(task: Task) {
    return (
      <DraggableChip
        task={task}
        color={colorOf(task)}
        overdue={isOverdue(task)}
        showTime={mode === 'week'}
        onOpen={() => setOpenId(task.id)}
      />
    );
  }

  /** A task in the day dialog, which sits above the grid: opens the task, no dragging. */
  function renderListedTask(task: Task) {
    return (
      <TaskChip
        task={task}
        color={colorOf(task)}
        overdue={isOverdue(task)}
        showTime
        onOpen={() => {
          setDayDialog(null);
          setOpenId(task.id);
        }}
      />
    );
  }

  /** Dropping a task on a day changes its due date; the due time stays. */
  function handleDragEnd({ active, over }: DragEndEvent) {
    setDragId(null);
    const task = tasks.data?.find((item) => item.id === active.id);
    if (!over || !task) return;
    const date = String(over.id);
    if (date === task.due_date) return;

    updateTask.mutate(
      { id: task.id, patch: { due_date: date } },
      {
        onError: () =>
          toast({
            tone: 'error',
            message: `Could not move “${task.title}” to ${dayHeading(date)}. It is back on its day.`,
          }),
      },
    );
  }

  if (!today || !current) {
    return <LoadingState label="Loading the calendar…" shape="calendar" />;
  }

  /** The day the view moves to: a week or a month away. */
  const step = (direction: 1 | -1) =>
    mode === 'week' ? shiftDays(current, direction * 7) : shiftMonth(current, direction);

  const openTask = tasks.data?.find((task) => task.id === openId);
  const dragTask = dragId ? tasks.data?.find((task) => task.id === dragId) : undefined;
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
        <ErrorState
          message="Could not load the tasks for this period."
          error={tasks.error}
          onRetry={() => void tasks.refetch()}
        />
      )}

      {tasks.data?.length === 0 && (
        <EmptyState
          message={
            'No tasks are due in this period. ' +
            (mode === 'week'
              ? 'Use the input under a day to add one.'
              : compact
                ? 'Pick a day and add one below.'
                : 'Click a day to add one.')
          }
        />
      )}

      <DndContext
        id="calendar"
        sensors={sensors}
        onDragStart={({ active }) => setDragId(String(active.id))}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setDragId(null)}
      >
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
              compact={
                compact ? { selected: selectedDay, colorOf, onSelect: setPickedDay } : undefined
              }
            />
          )}
        </div>
        <DragOverlay>
          {dragTask && (
            <TaskChip task={dragTask} color={colorOf(dragTask)} showTime={mode === 'week'} />
          )}
        </DragOverlay>
      </DndContext>

      {compact && mode === 'month' && selectedDay && (
        <SelectedDayList
          date={selectedDay}
          tasks={byDay.get(selectedDay) ?? []}
          isToday={selectedDay === today}
          list={list}
          renderTask={renderListedTask}
        />
      )}

      {dayDialog && (
        <DayTasksDialog
          key={dayDialog}
          date={dayDialog}
          tasks={byDay.get(dayDialog) ?? []}
          list={list}
          renderTask={renderListedTask}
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
