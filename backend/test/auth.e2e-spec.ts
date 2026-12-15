import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createTestApp } from './setup.js';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { getDrizzleToken } from '@nestjs/drizzle';
import { profiles, users } from '../src/db/schema.js';

describe('Auth (e2e)', () => {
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

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns 201 with token pair', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'john@example.com',
          fullName: 'John Doe',
          password: 'StrongP@ss123',
        });
      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
    });

    it('returns 400 when email or password is invalid', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'invalid-email',
          fullName: 'John Doe',
          password: '123',
        });
      expect(response.status).toBe(400);
    });

    it('returns 409 when email is already registered', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'john@example.com',
          fullName: 'John Doe',
          password: 'StrongP@ss123',
        });

      const response = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'john@example.com',
          fullName: 'Jane Doe',
          password: 'AnotherP@ss123',
        });
      expect(response.status).toBe(409);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with a valid credentials and returns 200 with token pair', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'john@example.com',
          fullName: 'John Doe',
          password: 'StrongP@ss123',
        });

      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'StrongP@ss123',
        });
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');
    });

    it('returns 400 when email or password is invalid', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'invalid-email',
          password: '123',
        });
      expect(response.status).toBe(400);
    });

    it('returns 401 when password is incorrect', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'john@example.com',
          fullName: 'John Doe',
          password: 'StrongP@ss123',
        });

      const response = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'WrongP@ss123',
        });
      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('refreshes the access token with a valid refresh token and returns 200 with new token pair', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'john@example.com',
          fullName: 'John Doe',
          password: 'StrongP@ss123',
        });

      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'StrongP@ss123',
        });

      const response = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({
          refreshToken: loginResponse.body.refreshToken,
        });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('accessToken');
      expect(response.body).toHaveProperty('refreshToken');

      expect(response.body.refreshToken).not.toBe(loginResponse.body.refreshToken);
    });

    it('returns 400 when refresh token is missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({});
      expect(response.status).toBe(400);
    });

    it('returns 401 when refresh token is invalid or expired', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({
          refreshToken: 'invalid-token',
        });
      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('revokes refresh token so it cannot be reused and returns 200', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({
          email: 'john@example.com',
          fullName: 'John Doe',
          password: 'StrongP@ss123',
        });
      const loginResponse = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'StrongP@ss123',
        });
      const response = await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Authorization', `Bearer ${loginResponse.body.accessToken}`)

      // revoked refresh token should not be usable anymore
      await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .send({ refreshToken: loginResponse.body.refreshToken })
        .expect(401);

      expect(response.status).toBe(200);
    });

    it('returns 401 when unauthenticated', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/auth/logout')
        .send({});
      expect(response.status).toBe(401);
    });
  });
});
