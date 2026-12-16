import { DrizzleQueryError } from 'drizzle-orm';
import { DatabaseError } from 'pg';

export function hasPgErrorCode(error: unknown, code: string): boolean {
  return (
    error instanceof DrizzleQueryError &&
    error.cause instanceof DatabaseError &&
    error.cause.code === code
  );
}
