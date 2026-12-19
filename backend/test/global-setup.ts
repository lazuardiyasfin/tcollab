import { PostgreSqlContainer } from '@testcontainers/postgresql'
import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Pool } from 'pg';

export async function setup() {
    const container = await new PostgreSqlContainer('postgres:18-alpine').start();
    const connectionUri = container.getConnectionUri();

    process.env.DATABASE_URL = connectionUri;
    process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-key';
    process.env.JWT_ACCESS_EXPIRES_IN ??= '15m';
    process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-key';
    process.env.JWT_REFRESH_EXPIRES_IN ??= '7d';
    process.env.ALLOWED_ORIGIN ??= 'http://localhost:5173';

    const uploadDir = await mkdtemp(join(tmpdir(), 'uploads-test-'));
    process.env.UPLOAD_DIR = uploadDir;

    const pool = new Pool({ connectionString: connectionUri });

    try {
        const db = drizzle({ client: pool });
        await migrate(db, { migrationsFolder: './drizzle' });
    } catch (error) {
        await container.stop();
        throw error;
    } finally {
        await pool.end();
    }

    return async () => {
        await container.stop();
        await rm(uploadDir, { recursive: true, force: true });
    }
}