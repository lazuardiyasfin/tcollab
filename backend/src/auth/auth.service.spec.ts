import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service.js';
import { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { UnauthorizedException } from '@nestjs/common/exceptions/index.js';
import { createHash } from 'crypto';
import { env } from '../config/env.js';

describe('AuthService', () => {
  let service: AuthService;

  const mockUsersService = {
    updateRefreshToken: vi.fn(),
    create: vi.fn(),
    findRawByEmail: vi.fn(),
    findRawById: vi.fn(),
  };

  const mockJwtService = {
    signAsync: vi.fn(),
    verifyAsync: vi.fn(),
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('register', () => {
    it('returns a token pair and saves the refresh token when given valid registration', async () => {
      const data = {
        "email": "john@example.com",
        "fullName": "John Doe",
        "password": "StrongP@ss123"
      };

      mockUsersService.create.mockResolvedValue({
        id: 1,
        email: data.email,
        fullName: data.fullName,
      });
      
      mockJwtService.signAsync.mockResolvedValueOnce('access-token');
      mockJwtService.signAsync.mockResolvedValueOnce('refresh-token');

      const result = await service.register(data);

      expect(mockUsersService.create).toHaveBeenCalledWith({
        email: data.email,
        passwordHash: expect.not.stringMatching(data.password),
        fullName: data.fullName,
      });
      expect(mockUsersService.updateRefreshToken).toHaveBeenCalledWith(1, expect.any(String));
      expect(result).toEqual(
        expect.objectContaining({
          accessToken: 'access-token',
          refreshToken: 'refresh-token',
        })
      );
    });
  });

  describe('login', () => {
    it('returns a token pair and saves the refresh token when given valid login credentials', async () => {
      const data = {
        "email": "john@example.com",
        "password": "StrongP@ss123"
      };

      const passwordHash = await bcrypt.hash(data.password, 4);

      mockUsersService.findRawByEmail.mockResolvedValue({
        id: 1,
        email: data.email,
        fullName: "John Doe",
        passwordHash: passwordHash,
      });

      mockJwtService.signAsync.mockResolvedValueOnce('access-token');
      mockJwtService.signAsync.mockResolvedValueOnce('refresh-token');

      const result = await service.login(data);

      expect(mockUsersService.findRawByEmail).toHaveBeenCalledWith(data.email);
      expect(mockUsersService.updateRefreshToken).toHaveBeenCalledWith(1, expect.any(String));
      expect(result).toEqual(
        expect.objectContaining({
          accessToken: 'access-token',
          refreshToken: 'refresh-token',
        })
      );
    });

    it('throws unauthorized error when email is not found', async () => {
      const data = {
        "email": "nonexistent@example.com",
        "password": "StrongP@ss123"
      };

      mockUsersService.findRawByEmail.mockResolvedValue(undefined);

      await expect(service.login(data)).rejects.toThrow(UnauthorizedException);
    });

    it('throws unauthorized error when password does not match', async () => {
      const data = {
        "email": "john@example.com",
        "password": "WrongP@ss123"
      };

      const passwordHash = await bcrypt.hash("StrongP@ss123", 4);

      mockUsersService.findRawByEmail.mockResolvedValue({
        id: 1,
        email: data.email,
        fullName: "John Doe",
        passwordHash: passwordHash,
      });

      await expect(service.login(data)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refreshTokens', () => {
    it('returns a token pair and saves the refresh token when given valid refresh token', async () => {
      const refreshToken = 'valid-refresh-token';

      const payload = {
        userId: 1,
        email: "john@example.com"
      };

      mockJwtService.verifyAsync.mockResolvedValue(payload);

      const storedRefreshTokenHash = createHash('sha256')
        .update(refreshToken)
        .digest('hex');

      mockUsersService.findRawById.mockResolvedValue({
        id: payload.userId,
        email: payload.email,
        passwordHash: "hashed-password",
        fullName: "John Doe",
        refreshTokenHash: storedRefreshTokenHash,
      });

      mockJwtService.signAsync.mockResolvedValueOnce('access-token');
      mockJwtService.signAsync.mockResolvedValueOnce('refresh-token');

      const result = await service.refreshTokens(refreshToken);

      expect(mockJwtService.verifyAsync).toHaveBeenCalledWith(
        refreshToken, 
        {
          secret: env.JWT_REFRESH_SECRET
        },
      );
      expect(mockUsersService.updateRefreshToken).toHaveBeenCalledWith(payload.userId, expect.any(String));
      expect(result).toEqual(
        expect.objectContaining({
          accessToken: 'access-token',
          refreshToken: 'refresh-token',
        })
      );
    });
      
    it('throws unauthorized error when refresh token is invalid or expired', async () => {
      const refreshToken = 'invalid-refresh-token';

      mockJwtService.verifyAsync.mockRejectedValue(new Error('Invalid token'));

      await expect(service.refreshTokens(refreshToken)).rejects.toThrow(UnauthorizedException);
    });

    it('throws unauthorized error when user is not found', async () => {
      const refreshToken = 'valid-refresh-token';

      mockJwtService.verifyAsync.mockResolvedValue({
        sub: 1,
        jti: 'some-jti',
      });

      mockUsersService.findRawById.mockResolvedValue(undefined);

      await expect(service.refreshTokens(refreshToken)).rejects.toThrow(UnauthorizedException);
    });

    it('throws unauthorized error when refresh token hash is missing', async () => {
      const refreshToken = 'valid-refresh-token';

      mockJwtService.verifyAsync.mockResolvedValue({
        sub: 1,
        jti: 'some-jti',
      });

      mockUsersService.findRawById.mockResolvedValue({
        id: 1,
        email: "john@example.com",
        passwordHash: "hashed-password",
        fullName: "John Doe",
        refreshTokenHash: null,
      });

      await expect(service.refreshTokens(refreshToken)).rejects.toThrow(UnauthorizedException);
    });

    it('throws unauthorized error when refresh token hash does not match', async () => {
      const refreshToken = 'valid-refresh-token';

      mockJwtService.verifyAsync.mockResolvedValue({
        sub: 1,
        jti: "some-jti",
      });

      mockUsersService.findRawById.mockResolvedValue({
        id: 1,
        email: "john@example.com",
        passwordHash: "hashed-password",
        fullName: "John Doe",
        refreshTokenHash: "different-hash",
      });

      await expect(service.refreshTokens(refreshToken)).rejects.toThrow(UnauthorizedException);
    });
  })

  describe('logout', () => {
    it('removes the refresh token hash from the user record', async () => {
      const userId = 42;

      await service.logout(userId);

      expect(mockUsersService.updateRefreshToken).toHaveBeenCalledWith(userId, null);
    });
  });
});
