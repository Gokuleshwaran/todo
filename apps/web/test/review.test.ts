import { describe, expect, it } from 'vitest';
import type { ProjectWithCount, Task } from '@todo/shared';
import { groupByProject } from '../src/lib/review';

const task = (id: string, project_id: string | null) => ({ id, project_id }) as Task;
const project = (id: string, name: string) => ({ id, name, color: '#ef4444' }) as ProjectWithCount;

describe('groupByProject', () => {
  it('groups tasks by project, by name, with the Inbox last', () => {
    const groups = groupByProject(
      [task('1', null), task('2', 'w'), task('3', 'h'), task('4', 'w')],
      [project('w', 'Work'), project('h', 'Home')],
    );

    expect(groups.map((group) => [group.name, group.tasks.map((item) => item.id)])).toEqual([
      ['Home', ['3']],
      ['Work', ['2', '4']],
      ['Inbox', ['1']],
    ]);
  });

  it('lists a task of an unknown project with the Inbox', () => {
    const groups = groupByProject([task('1', 'gone')], []);
    expect(groups).toMatchObject([{ projectId: null, name: 'Inbox' }]);
  });
});
