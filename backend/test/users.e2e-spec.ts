import { INestApplication } from "@nestjs/common";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import request from 'supertest';
import { App } from "supertest/types.js";
import { createTestApp } from "./setup.js";
import { getDrizzleToken } from "@nestjs/drizzle";
import { profiles, users } from "../src/db/schema.js";

describe('Users (e2e)', () => {
    let app: INestApplication<App>;
    let db: NodePgDatabase;

    beforeAll(async () => {
        app = await createTestApp();
        db = app.get(getDrizzleToken());
    });

    afterAll(async () => {
        await app.close();
    });

    beforeEach(async () => {
        await db.delete(profiles);
        await db.delete(users);
    });

    describe('GET /api/users/me', () => {
        it('returns the profile of the authenticated user', async () => {
            const agent = request.agent(app.getHttpServer());
            
            await agent
                .post('/api/auth/register')
                .send({
                    email: 'john@example.com',
                    password: 'StrongP@ss123',
                    fullName: 'Test User'
                })
                .expect(201);

            const response = await agent.get('/api/users/me');

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                id: expect.any(Number),
                email: 'john@example.com',
                fullName: 'Test User',
                profilePicturePath: null,
                bio: null,
                phoneNumber: null,
                skills: [],
                socialLinks: {},
                isOpenToTeam: false,
            });
        });

        it('returns 401 when unauthenticated', async () => {
            const response = await request(app.getHttpServer())
                .get('/api/users/me');

            expect(response.status).toBe(401);
        });
    });
});