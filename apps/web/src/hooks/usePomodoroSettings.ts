import {
  BREAK_MINUTES_KEY,
  breakMinutesFrom,
  WORK_MINUTES_KEY,
  workMinutesFrom,
} from '@/lib/pomodoro';
import { useStoredValue } from './useStoredValue';

/** Focus and break lengths in minutes (defaults 25 and 5), remembered in this browser. */
export function usePomodoroSettings() {
  const [work, setWork] = useStoredValue(WORK_MINUTES_KEY, '');
  const [rest, setRest] = useStoredValue(BREAK_MINUTES_KEY, '');

  return {
    workMinutes: workMinutesFrom(work),
    breakMinutes: breakMinutesFrom(rest),
    save: (workMinutes: number, breakMinutes: number) => {
      setWork(String(workMinutes));
      setRest(String(breakMinutes));
    },
  };
}
