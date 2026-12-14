import { randomUUID } from 'node:crypto';

/**
 * In-memory stand-in for the parts of the Supabase client the API uses, so
 * route tests run without a database. It mimics Row Level Security: a client
 * created for a user only sees and changes that user's rows.
 *
 * Supported: from(table).select() / insert() / update() / delete(), the
 * filters eq / neq / in / is / ilike / lt / lte / gte, order / limit / range, and single /
 * maybeSingle. Column defaults can be registered per table with setDefaults().
 */

export type Row = Record<string, unknown>;

export interface FakeError {
  code: string;
  message: string;
}

export interface FakeResult<T> {
  data: T | null;
  error: FakeError | null;
}

type Action = 'select' | 'insert' | 'update' | 'delete';
type Expect = 'many' | 'single' | 'maybeSingle';
type Predicate = (row: Row) => boolean;

export class FakeDatabase {
  private readonly tables = new Map<string, Row[]>();
  private readonly defaults = new Map<string, Row>();

  table(name: string): Row[] {
    let rows = this.tables.get(name);
    if (!rows) {
      rows = [];
      this.tables.set(name, rows);
    }
    return rows;
  }

  /** Puts rows straight into a table, bypassing the user filter. */
  seed(name: string, rows: Row[]): void {
    this.table(name).push(...rows.map((row) => ({ ...row })));
  }

  /** Column defaults applied on insert, standing in for the database's own defaults. */
  setDefaults(name: string, row: Row): void {
    this.defaults.set(name, row);
  }

  defaultsFor(name: string): Row {
    return this.defaults.get(name) ?? {};
  }

  /** Clears every row; registered defaults are kept. */
  reset(): void {
    this.tables.clear();
  }
}

class FakeQuery implements PromiseLike<FakeResult<Row[] | Row>> {
  private action: Action = 'select';
  private payload: Row[] = [];
  private patch: Row = {};
  private readonly predicates: Predicate[] = [];
  private readonly sorts: { column: string; ascending: boolean; nullsFirst: boolean }[] = [];
  private max: number | null = null;
  private offset = 0;
  private expectation: Expect = 'many';

  constructor(
    private readonly rows: Row[],
    private readonly userId: string,
    private readonly defaults: Row = {},
  ) {}

  select(_columns?: string): this {
    return this;
  }

  insert(values: Row | Row[]): this {
    this.action = 'insert';
    this.payload = Array.isArray(values) ? values : [values];
    return this;
  }

  update(values: Row): this {
    this.action = 'update';
    this.patch = values;
    return this;
  }

  delete(): this {
    this.action = 'delete';
    return this;
  }

  eq(column: string, value: unknown): this {
    this.predicates.push((row) => row[column] === value);
    return this;
  }

  neq(column: string, value: unknown): this {
    this.predicates.push((row) => row[column] !== value);
    return this;
  }

  in(column: string, values: unknown[]): this {
    this.predicates.push((row) => values.includes(row[column]));
    return this;
  }

  is(column: string, value: null | boolean): this {
    this.predicates.push((row) => (row[column] ?? null) === value);
    return this;
  }

  /** Case-insensitive LIKE: % is any text, _ is one character, backslash escapes either. */
  ilike(column: string, pattern: string): this {
    let source = '';
    for (let index = 0; index < pattern.length; index += 1) {
      const char = pattern.charAt(index);
      if (char === '\\' && index + 1 < pattern.length) {
        index += 1;
        source += pattern.charAt(index).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      } else if (char === '%') {
        source += '.*';
      } else if (char === '_') {
        source += '.';
      } else {
        source += char.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }
    }
    const matcher = new RegExp(`^${source}$`, 'is');
    this.predicates.push((row) => typeof row[column] === 'string' && matcher.test(row[column]));
    return this;
  }

  /** Like Postgres comparisons, these never match a null value. */
  lte(column: string, value: string | number): this {
    this.predicates.push((row) => row[column] != null && (row[column] as typeof value) <= value);
    return this;
  }

  lt(column: string, value: string | number): this {
    this.predicates.push((row) => row[column] != null && (row[column] as typeof value) < value);
    return this;
  }

  gte(column: string, value: string | number): this {
    this.predicates.push((row) => row[column] != null && (row[column] as typeof value) >= value);
    return this;
  }

  /** Can be called more than once; earlier calls take precedence, as in Supabase. */
  order(column: string, options: { ascending?: boolean; nullsFirst?: boolean } = {}): this {
    const ascending = options.ascending ?? true;
    // Postgres puts nulls last when ascending and first when descending.
    this.sorts.push({ column, ascending, nullsFirst: options.nullsFirst ?? !ascending });
    return this;
  }

  limit(count: number): this {
    this.max = count;
    return this;
  }

  /** Rows `from` to `to` (both included) of the sorted result. */
  range(from: number, to: number): this {
    this.offset = from;
    this.max = to - from + 1;
    return this;
  }

  single(): PromiseLike<FakeResult<Row>> {
    this.expectation = 'single';
    return this as unknown as PromiseLike<FakeResult<Row>>;
  }

  maybeSingle(): PromiseLike<FakeResult<Row>> {
    this.expectation = 'maybeSingle';
    return this as unknown as PromiseLike<FakeResult<Row>>;
  }

  then<TResult1 = FakeResult<Row[] | Row>, TResult2 = never>(
    onfulfilled?: ((value: FakeResult<Row[] | Row>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected);
  }

  private visible(): Row[] {
    return this.rows.filter(
      (row) => row.user_id === this.userId && this.predicates.every((test) => test(row)),
    );
  }

  private run(): FakeResult<Row[] | Row> {
    let result: Row[];

    switch (this.action) {
      case 'insert': {
        const foreign = this.payload.some(
          (row) => row.user_id !== undefined && row.user_id !== this.userId,
        );
        if (foreign) {
          return {
            data: null,
            error: { code: '42501', message: 'new row violates row-level security policy' },
          };
        }
        const now = new Date().toISOString();
        result = this.payload.map((row) => ({
          id: randomUUID(),
          created_at: now,
          updated_at: now,
          ...this.defaults,
          ...row,
          user_id: this.userId,
        }));
        this.rows.push(...result);
        break;
      }
      case 'update': {
        result = this.visible();
        const now = new Date().toISOString();
        for (const row of result) {
          Object.assign(row, this.patch, { updated_at: now });
        }
        break;
      }
      case 'delete': {
        result = this.visible();
        for (const row of result) {
          this.rows.splice(this.rows.indexOf(row), 1);
        }
        break;
      }
      default:
        result = this.visible();
    }

    let output = result.map((row) => ({ ...row }));
    if (this.sorts.length > 0) {
      output.sort((a, b) => {
        for (const { column, ascending, nullsFirst } of this.sorts) {
          const left = a[column] ?? null;
          const right = b[column] ?? null;
          if (left === right) continue;
          if (left === null) return nullsFirst ? -1 : 1;
          if (right === null) return nullsFirst ? 1 : -1;
          const order = String(left).localeCompare(String(right), undefined, { numeric: true });
          if (order !== 0) return ascending ? order : -order;
        }
        return 0;
      });
    }
    if (this.max !== null) {
      output = output.slice(this.offset, this.offset + this.max);
    }

    if (this.expectation === 'many') {
      return { data: output, error: null };
    }
    if (output.length === 1) {
      return { data: output[0] ?? null, error: null };
    }
    if (output.length === 0 && this.expectation === 'maybeSingle') {
      return { data: null, error: null };
    }
    return {
      data: null,
      error: { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' },
    };
  }
}

export interface FakeSupabaseClient {
  from(table: string): FakeQuery;
}

/** A client acting as `userId`, the way a per-request client carries the caller's token. */
export function createFakeSupabase(db: FakeDatabase, userId: string): FakeSupabaseClient {
  return {
    from: (table) => new FakeQuery(db.table(table), userId, db.defaultsFor(table)),
  };
}
