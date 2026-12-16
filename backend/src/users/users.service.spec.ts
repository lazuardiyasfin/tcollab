import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service.js';
import { getDrizzleToken } from '@nestjs/drizzle';
import { ConflictException } from '@nestjs/common';
import { DrizzleQueryError } from 'drizzle-orm';
import { DatabaseError } from 'pg';

describe('UsersService', () => {
  let service: UsersService;

  const mockDb = {
    transaction: vi.fn((callback) => callback(mockDb)),
    where: vi.fn(),

    insert: vi.fn().mockReturnThis(),
    values: vi.fn().mockReturnThis(),
    returning: vi.fn(),

    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),

    update: vi.fn().mockReturnThis(),
    set: vi.fn().mockReturnThis(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getDrizzleToken(),
          useValue: mockDb,
        }
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  describe('create', () => {
    it('creates and returns a new user', async () => {
      const data = {
        email: 'john@example.com',
        passwordHash: 'hashedpassword',
        fullName: 'John Doe',
      };

      mockDb.returning
        .mockResolvedValueOnce([{
          id: 1,
          email: data.email,
          passwordHash: data.passwordHash,
        }])
        .mockResolvedValueOnce([{
          userId: 1,
          fullName: data.fullName,
        }]);

      const result = await service.create(data);

      expect(mockDb.transaction).toHaveBeenCalledTimes(1);
      expect(mockDb.insert).toHaveBeenCalledTimes(2);
      expect(mockDb.values).toHaveBeenNthCalledWith(1, {
        email: data.email,
        passwordHash: data.passwordHash,
      });
      expect(mockDb.values).toHaveBeenNthCalledWith(2, {
        userId: 1,
        fullName: data.fullName,
      });
      expect(result).toEqual({
        id: 1,
        email: data.email,
        fullName: data.fullName,
      });
    });

    it('throws ConflictException when email already exists (pg code 23505)', async () => {
      const data = {
        email: 'john@example.com',
        passwordHash: 'hashedpassword',
        fullName: 'John Doe',
      };

      const pgError = new DatabaseError('duplicate key value', 0, 'error');
      pgError.code = '23505';
      const drizzleError = new DrizzleQueryError('insert into users ...', [], pgError);

      mockDb.returning.mockRejectedValueOnce(drizzleError);

      await expect(service.create(data)).rejects.toThrow(
        new ConflictException('Email is already registered'),
      );
    });

    it('rethrows unexpected errors that are not unique violations', async () => {
      const data = {
        email: 'john@example.com',
        passwordHash: 'hashedpassword',
        fullName: 'John Doe',
      };

      const unexpectedError = new Error('Database connection lost');
      mockDb.returning.mockRejectedValueOnce(unexpectedError);

      await expect(service.create(data)).rejects.toThrow('Database connection lost');
    });
  });

  describe('findRawByEmail', () => {
    it('returns user data if email exists', async () => {
      const email = 'john@example.com'

      const row = {
        id: 1,
        email: email,
        passwordHash: 'hashedpassword',
        refreshTokenHash: 'hashedrefreshtoken',
        fullName: 'John Doe',
      }

      mockDb.where.mockReturnValue([row]);

      const result = await service.findRawByEmail(email);

      expect(result).toEqual(row);
    });

    it('returns undefined if email does not exist', async () => {
      const email = 'jane@example.com';

      mockDb.where.mockReturnValue([]);

      const result = await service.findRawByEmail(email);

      expect(result).toBeUndefined();
    });
  });

  describe('findRawById', () => {
    it('returns user data if id exists', async () => {
      const id = 1;

      const row = {
        id: id,
        email: 'john@example.com',
        passwordHash: 'hashedpassword',
        refreshTokenHash: 'hashedrefreshtoken',
        fullName: 'John Doe',
      };

      mockDb.where.mockReturnValue([row]);

      const result = await service.findRawById(id);

      expect(result).toEqual(row);
    });

    it('returns undefined if id does not exist', async () => {
      const id = 2;

      mockDb.where.mockReturnValue([]);

      const result = await service.findRawById(id);

      expect(result).toBeUndefined();
    });
  });

  describe('updateRefreshToken', () => {
    it('updates the refresh token hash for a user', async () => {
      const userId = 1;
      const refreshTokenHash = 'newhashedrefreshtoken';

      await service.updateRefreshToken(userId, refreshTokenHash);

      expect(mockDb.update).toHaveBeenCalledTimes(1);
      expect(mockDb.set).toHaveBeenCalledWith({ refreshTokenHash });
      expect(mockDb.where).toHaveBeenCalledTimes(1);
    });

    it('resets the refresh token hash to null for a user', async () => {
      const userId = 1;
      const refreshTokenHash = null;

      await service.updateRefreshToken(userId, refreshTokenHash);

      expect(mockDb.update).toHaveBeenCalledTimes(1);
      expect(mockDb.set).toHaveBeenCalledWith({ refreshTokenHash });
      expect(mockDb.where).toHaveBeenCalledTimes(1);
    });
  });

  describe('getProfile', () => {
    it('returns user profile data if userId exists', async () => {
      const userId = 1;

      const row = {
        id: userId,
        email: 'john@example.com',
        fullName: 'John Doe',
      };

      mockDb.where.mockReturnValue([row]);

      const result = await service.getProfile(userId);

      expect(result).toEqual(row);
    });

    it('throws not found error if userId does not exist', async () => {
      const userId = 2;

      mockDb.where.mockReturnValue([]);

      await expect(service.getProfile(userId)).rejects.toThrow('User not found');
    });
  });
});