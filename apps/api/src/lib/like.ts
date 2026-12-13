/**
 * Escapes the LIKE wildcards in text typed by a user, so "100%" or "a_b" is
 * searched for literally. Backslash is the escape character in Postgres.
 */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}
