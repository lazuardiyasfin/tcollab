import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service.js';
import { getDrizzleToken } from '@nestjs/drizzle';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { DrizzleQueryError } from 'drizzle-orm';
import { DatabaseError } from 'pg';
import { StorageService } from '../storage/storage.service.js';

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

  const mockStorageService = {
    saveFile: vi.fn(),
    deleteFile: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getDrizzleToken(),
          useValue: mockDb,
        },
        {
          provide: StorageService,
          useValue: mockStorageService,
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

  describe('updateProfile', () => {
    const updateData = {
      fullName: 'John Doe Updated',
      bio: 'Updated bio',
      phoneNumber: '+1 987-654-3210',
      skills: ['JavaScript', 'TypeScript'],
      socialLinks: {
        github: 'https://github.com/johndoe',
        linkedin: 'https://linkedin.com/in/johndoe',
      },
      isOpenToTeam: true,
    }

    const mockProfile = {
      id: 1,
      email: 'john@example.com',
      profilePicturePath: null,
      ...updateData,
    }

    it('updates the user profile data', async () => {
      const userId = 1;
      mockDb.where.mockReturnValueOnce(mockDb);
      mockDb.returning.mockReturnValueOnce([{ userId }]);

      const getProfileSpy = vi
        .spyOn(service, 'getProfile')
        .mockResolvedValueOnce(mockProfile);

      const result = await service.updateProfile(userId, updateData);

      expect(mockDb.update).toHaveBeenCalledTimes(1);
      expect(mockDb.set).toHaveBeenCalledWith(updateData);
      expect(getProfileSpy).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockProfile);
    });

    it('returns the existing profile if no changes are provided', async () => {
      const userId = 1;
      const getProfileSpy = vi
        .spyOn(service, 'getProfile')
        .mockResolvedValueOnce(mockProfile);

      const result = await service.updateProfile(userId, {});

      expect(mockDb.update).not.toHaveBeenCalled();
      expect(getProfileSpy).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockProfile);
    });

    it('throws not found error if userId does not exist', async () => {
      const userId = 2;
      mockDb.where.mockReturnValueOnce(mockDb);
      mockDb.returning.mockReturnValueOnce([]);

      const getProfileSpy = vi.spyOn(service, 'getProfile');

      await expect(service.updateProfile(userId, updateData)).rejects.toThrow(NotFoundException);
      expect(getProfileSpy).not.toHaveBeenCalled();
    });
  });

  describe('updateProfilePicture', () => {
    const mockProfile = {
      id: 1,
      email: 'john@example.com',
      fullName: 'John Doe',
      profilePicturePath: 'path/to/avatar.png',
      bio: 'Software developer with 5 years of experience',
      phoneNumber: '+1 123-456-7890',
      skills: ['JavaScript', 'TypeScript'],
      socialLinks: { linkedin: 'https://linkedin.com/in/johndoe' },
      isOpenToTeam: true,
    };

    it('updates the user profile picture', async () => {
      const userId = 1;
      const avatarBuffer = Buffer.from('fake-image-data');

      mockDb.where.mockReturnValueOnce([{ profilePicturePath: mockProfile.profilePicturePath }]);

      const newPath = 'path/to/new/avatar.png';
      mockStorageService.saveFile.mockResolvedValueOnce(newPath);

      mockDb.where.mockReturnValueOnce(mockDb);
      mockDb.returning.mockReturnValueOnce([{ userId }]);

      const getProfileSpy = vi
        .spyOn(service, 'getProfile')
        .mockResolvedValueOnce({ ...mockProfile, profilePicturePath: newPath });

      const result = await service.updateProfilePicture(userId, avatarBuffer);

      expect(mockStorageService.saveFile).toHaveBeenCalledWith(avatarBuffer, 'avatars');
      expect(mockDb.update).toHaveBeenCalledTimes(1);
      expect(mockDb.set).toHaveBeenCalledWith({ profilePicturePath: newPath });
      expect(getProfileSpy).toHaveBeenCalledWith(userId);
      expect(result).toEqual({ ...mockProfile, profilePicturePath: newPath });
    });

    it('throws not found error if userId does not exist', async () => {
      const userId = 2;
      const avatarBuffer = Buffer.from('fake-image-data');

      mockDb.where.mockReturnValueOnce([]);

      await expect(service.updateProfilePicture(userId, avatarBuffer)).rejects.toThrow(NotFoundException);
    });

    it('skips deleting the old profile picture if it does not exist', async () => {
      const userId = 1;
      const avatarBuffer = Buffer.from('fake-image-data');

      mockDb.where.mockReturnValueOnce([{ profilePicturePath: null }]);

      const newPath = 'path/to/new/avatar.png';
      mockStorageService.saveFile.mockResolvedValueOnce(newPath);

      mockDb.where.mockReturnValueOnce(mockDb);
      mockDb.returning.mockReturnValueOnce([{ userId }]);

      vi.spyOn(service, 'getProfile')
        .mockResolvedValueOnce({ ...mockProfile, profilePicturePath: newPath });

      const result = await service.updateProfilePicture(userId, avatarBuffer);

      expect(mockStorageService.deleteFile).not.toHaveBeenCalled();
      expect(result).toEqual({ ...mockProfile, profilePicturePath: newPath });
    });

    it('rolls back the new profile picture if updating the database fails', async () => {
      const userId = 1;
      const avatarBuffer = Buffer.from('fake-image-data');

      mockDb.where.mockReturnValueOnce([{ profilePicturePath: mockProfile.profilePicturePath }]);

      const newPath = 'path/to/new/avatar.png';
      mockStorageService.saveFile.mockResolvedValueOnce(newPath);

      mockDb.where.mockReturnValueOnce(mockDb);
      mockDb.returning.mockRejectedValueOnce(new Error('Database update failed'));

      await expect(service.updateProfilePicture(userId, avatarBuffer)).rejects.toThrow('Database update failed');

      expect(mockStorageService.deleteFile).toHaveBeenCalledWith(newPath);
    });
  });

  describe('deleteProfilePicture', () => {
    const mockProfile = {
      id: 1,
      email: 'john@example.com',
      fullName: 'John Doe',
      profilePicturePath: 'path/to/avatar.png',
      bio: 'Software developer with 5 years of experience',
      phoneNumber: '+1 123-456-7890',
      skills: ['JavaScript', 'TypeScript'],
      socialLinks: { linkedin: 'https://linkedin.com/in/johndoe' },
      isOpenToTeam: true,
    };

    it('deletes the user profile picture', async () => {
      const userId = 1;

      mockDb.where.mockReturnValueOnce([{ profilePicturePath: mockProfile.profilePicturePath }]);

      mockDb.where.mockReturnValueOnce(mockDb);
      mockDb.returning.mockReturnValueOnce([{ userId }]);

      const getProfileSpy = vi
        .spyOn(service, 'getProfile')
        .mockResolvedValueOnce({ ...mockProfile, profilePicturePath: null });

      const result = await service.deleteProfilePicture(userId);

      expect(mockStorageService.deleteFile).toHaveBeenCalledWith(mockProfile.profilePicturePath);
      expect(mockDb.update).toHaveBeenCalledTimes(1);
      expect(mockDb.set).toHaveBeenCalledWith({ profilePicturePath: null });
      expect(getProfileSpy).toHaveBeenCalledWith(userId);
      expect(result).toEqual({ ...mockProfile, profilePicturePath: null });
    });

    it('throws not found error if userId does not exist', async () => {
      const userId = 2;

      mockDb.where.mockReturnValueOnce([]);

      await expect(service.deleteProfilePicture(userId)).rejects.toThrow(NotFoundException);
      expect(mockDb.update).not.toHaveBeenCalled();
      expect(mockStorageService.deleteFile).not.toHaveBeenCalled();
    });

    it('does nothing when the user has no profile picture', async () => {
      const userId = 1;
      const profileWithoutPicture = { ...mockProfile, profilePicturePath: null };

      mockDb.where.mockReturnValueOnce([{ profilePicturePath: null }]);

      const getProfileSpy = vi
        .spyOn(service, 'getProfile')
        .mockResolvedValueOnce(profileWithoutPicture);

      const result = await service.deleteProfilePicture(userId);

      expect(mockDb.update).not.toHaveBeenCalled();
      expect(mockStorageService.deleteFile).not.toHaveBeenCalled();
      expect(getProfileSpy).toHaveBeenCalledWith(userId);
      expect(result).toEqual(profileWithoutPicture);
    });
  });
});