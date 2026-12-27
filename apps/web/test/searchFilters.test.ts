import { describe, expect, it } from 'vitest';
import {
  hasSearchFilters,
  parseSearchFilters,
  searchApiQuery,
  withParam,
} from '@/lib/searchFilters';

const PROJECT = '11111111-1111-4111-8111-111111111111';

describe('search filters', () => {
  it('reads valid filters from the URL', () => {
    const params = new URLSearchParams(
      `q=+report+&project_id=${PROJECT}&priority=2&status=done&from=2026-12-01&to=2026-12-31`,
    );

    expect(parseSearchFilters(params)).toEqual({
      q: 'report',
      project_id: PROJECT,
      priority: 2,
      status: 'done',
      from: '2026-12-01',
      to: '2026-12-31',
    });
  });

  it('drops malformed values', () => {
    expect(parseSearchFilters(new URLSearchParams('status=open'))).toEqual({ status: 'open' });
    const params = new URLSearchParams('q=+&project_id=abc&priority=9&status=later&from=soon');

    expect(parseSearchFilters(params)).toEqual({});
    expect(hasSearchFilters(parseSearchFilters(params))).toBe(false);
  });

  it('builds the API query, sending q as search', () => {
    expect(searchApiQuery({ q: '100% done', priority: 1 })).toBe(
      'view=search&search=100%25+done&priority=1',
    );
  });

  it('sets and removes one parameter, keeping the others', () => {
    expect(withParam('q=report', 'priority', '2')).toBe('/search?q=report&priority=2');
    expect(withParam('q=report&priority=2', 'priority', '')).toBe('/search?q=report');
    expect(withParam('q=report', 'q', '')).toBe('/search');
  });
});
