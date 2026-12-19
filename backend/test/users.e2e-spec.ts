import { INestApplication } from "@nestjs/common";
import { NodePgDatabase } from "drizzle-orm/node-postgres";
import request from 'supertest';
import { App } from "supertest/types.js";
import { createTestApp } from "./setup.js";
import { getDrizzleToken } from "@nestjs/drizzle";
import { profiles, users } from "../src/db/schema.js";
import sharp from "sharp";

describe('Users (e2e)', () => {
    let app: INestApplication<App>;
    let db: NodePgDatabase;

    beforeAll(async () => {
        app = await createTestApp();
        db = app.get(getDrizzleToken());
    });

    afterAll(async () => {
        await app?.close();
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

    describe('PATCH /api/users/me', () => {
        it('updates the profile of the authenticated user', async () => {
            const agent = request.agent(app.getHttpServer());

            await agent
                .post('/api/auth/register')
                .send({
                    email: 'john@example.com',
                    password: 'StrongP@ss123',
                    fullName: 'Test User'
                })
                .expect(201);

            const payload = {
                fullName: 'John Doe Updated',
                bio: 'Updated bio',
                phoneNumber: '+1 987-654-3210',
                skills: ['JavaScript', 'TypeScript'],
                socialLinks: {
                    github: 'https://github.com/johndoe',
                    linkedin: 'https://linkedin.com/in/johndoe'
                },
                isOpenToTeam: true,
            };

            const response = await agent
                .patch('/api/users/me')
                .send(payload);

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                id: expect.any(Number),
                email: 'john@example.com',
                profilePicturePath: null,
                ...payload,
            });
        });

        it('clears nullable fields when empty strings are provided', async () => {
            const agent = request.agent(app.getHttpServer());

            await agent
                .post('/api/auth/register')
                .send({
                    email: 'john@example.com',
                    password: 'StrongP@ss123',
                    fullName: 'Test User'
                })
                .expect(201);

            const response = await agent
                .patch('/api/users/me')
                .send({
                    bio: '',
                    phoneNumber: '',
                });

            expect(response.status).toBe(200);
            expect(response.body.bio).toBeNull();
            expect(response.body.phoneNumber).toBeNull();
        });

        it('return 400 when socialLinks contains invalid URLS', async () => {
            const agent = request.agent(app.getHttpServer());

            await agent
                .post('/api/auth/register')
                .send({
                    email: 'john@example.com',
                    password: 'StrongP@ss123',
                    fullName: 'Test User'
                })
                .expect(201);

            const response = await agent
                .patch('/api/users/me')
                .send({
                    socialLinks: {
                        website: 'javascript:alert(1)',
                    },
                });

            expect(response.status).toBe(400);
        });

        it('returns 401 when unauthenticated', async () => {
            const response = await request(app.getHttpServer())
                .patch('/api/users/me')
                .send({
                    fullName: 'John Doe Updated',
                });

            expect(response.status).toBe(401);
        });
    });

    describe('PATCH /api/users/me/avatar', () => {
        let pngBuffer: Buffer;

        beforeAll(async () => {
            pngBuffer = await sharp({
                create: {
                    width: 100,
                    height: 100,
                    channels: 4,
                    background: { r: 255, g: 0, b: 0, alpha: 1 },
                },
            })
                .png()
                .toBuffer();
        });

        it('uploads an avatar for the authenticated user', async () => {
            const agent = request.agent(app.getHttpServer());

            await agent
                .post('/api/auth/register')
                .send({
                    email: 'john@example.com',
                    password: 'StrongP@ss123',
                    fullName: 'Test User'
                })
                .expect(201);

            const response = await agent
                .patch('/api/users/me/avatar')
                .attach('file', pngBuffer, {
                    filename: 'avatar.png',
                    contentType: 'image/png',
                });

            expect(response.status).toBe(200);
            expect(response.body.profilePicturePath).toMatch(/avatars\/[a-f0-9\\-]+\.webp$/);
        });

        it('returns 422 when the uploaded file is not an image', async () => {
            const agent = request.agent(app.getHttpServer());

            await agent
                .post('/api/auth/register')
                .send({
                    email: 'john@example.com',
                    password: 'StrongP@ss123',
                    fullName: 'Test User'
                })
                .expect(201);

            const response = await agent
                .patch('/api/users/me/avatar')
                .attach('file', Buffer.from('fake text content'), {
                    filename: 'avatar.txt',
                    contentType: 'text/plain',
                });

            expect(response.status).toBe(422);
        });

        it('returns 401 when unauthenticated', async () => {
            const response = await request(app.getHttpServer())
                .patch('/api/users/me/avatar')
                .attach('file', Buffer.from('fake image content'), 'avatar.png');

            expect(response.status).toBe(401);
        });
    });

    describe('DELETE /api/users/me/avatar', () => {
        let pngBuffer: Buffer;

        beforeAll(async () => {
            pngBuffer = await sharp({
                create: {
                    width: 100,
                    height: 100,
                    channels: 4,
                    background: { r: 255, g: 0, b: 0, alpha: 1 },
                },
            })
                .png()
                .toBuffer();
        });

        it('deletes the avatar of the authenticated user', async () => {
            const agent = request.agent(app.getHttpServer());

            await agent
                .post('/api/auth/register')
                .send({
                    email: 'john@example.com',
                    password: 'StrongP@ss123',
                    fullName: 'Test User'
                })
                .expect(201);

            const uploadResponse = await agent
                .patch('/api/users/me/avatar')
                .attach('file', pngBuffer, 'avatar.png')
                .expect(200);

            expect(uploadResponse.body.profilePicturePath).toBeTruthy();

            const deleteResponse = await agent
                .delete('/api/users/me/avatar');

            expect(deleteResponse.status).toBe(200);
            expect(deleteResponse.body.profilePicturePath).toBeNull();

            const getProfileResponse = await agent.get(`/uploads/${uploadResponse.body.profilePicturePath}`);
            expect(getProfileResponse.status).toBe(404);
        });

        it('does nothing if the user does not have an avatar', async () => {
            const agent = request.agent(app.getHttpServer());

            await agent
                .post('/api/auth/register')
                .send({
                    email: 'john@example.com',
                    password: 'StrongP@ss123',
                    fullName: 'Test User'
                })
                .expect(201);

            const deleteResponse = await agent
                .delete('/api/users/me/avatar');

            expect(deleteResponse.status).toBe(200);
            expect(deleteResponse.body.profilePicturePath).toBeNull();
        });

        it('returns 401 when unauthenticated', async () => {
            const response = await request(app.getHttpServer())
                .delete('/api/users/me/avatar');

            expect(response.status).toBe(401);
        });
    });
});