import { describe, expect, it } from 'vitest';
import {
  createProjectSchema,
  listProjectsQuerySchema,
  PROJECT_COLORS,
  updateProjectSchema,
} from '../src/schemas/project';

describe('project schemas', () => {
  it('trims the name and accepts a palette colour', () => {
    expect(createProjectSchema.parse({ name: '  Work ', color: PROJECT_COLORS[2] })).toEqual({
      name: 'Work',
      color: PROJECT_COLORS[2],
    });
  });

  it('rejects an empty name, a long name and a colour outside the palette', () => {
    expect(createProjectSchema.safeParse({ name: ' ' }).success).toBe(false);
    expect(createProjectSchema.safeParse({ name: 'a'.repeat(101) }).success).toBe(false);
    expect(createProjectSchema.safeParse({ name: 'Work', color: '#123456' }).success).toBe(false);
  });

  it('needs at least one field to update', () => {
    expect(updateProjectSchema.safeParse({}).success).toBe(false);
    expect(updateProjectSchema.safeParse({ archived: true }).success).toBe(true);
  });

  it('reads include_archived from the query string', () => {
    expect(listProjectsQuerySchema.parse({})).toEqual({ include_archived: false });
    expect(listProjectsQuerySchema.parse({ include_archived: 'true' })).toEqual({
      include_archived: true,
    });
    expect(listProjectsQuerySchema.safeParse({ include_archived: 'yes' }).success).toBe(false);
  });
});
