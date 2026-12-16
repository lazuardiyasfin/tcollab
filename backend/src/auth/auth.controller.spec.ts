import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { UnauthorizedException } from '@nestjs/common';
import jwtConfig from './config/jwt.config.js';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    register: vi.fn(),
    login: vi.fn(),
    refreshTokens: vi.fn(),
    logout: vi.fn(),
  };

  const mockJwtConfiguration = {
    accessCookieOptions: { httpOnly: true, secure: false, sameSite: 'lax' as const, maxAge: 900_000 },
    refreshCookieOptions: { httpOnly: true, secure: false, sameSite: 'lax' as const, path: '/auth', maxAge: 604_800_000 },
  };

  const createMockResponse = () => {
    const res: any = {};
    res.cookie = vi.fn().mockReturnValue(res);
    res.clearCookie = vi.fn().mockReturnValue(res);
    return res;
  }

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
        },
        {
          provide: jwtConfig.KEY,
          useValue: mockJwtConfiguration,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('delegates register to AuthService', async () => {
    const dto = {
      email: 'john@example.com',
      fullName: 'John Doe',
      password: 'StrongP@ss123',
    };
    const res = createMockResponse();
    const authResult = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: { userId: 1, email: 'john@example.com', fullName: 'John Doe' },
    };

    mockAuthService.register.mockResolvedValue(authResult);

    const result = await controller.register(dto, res);

    expect(mockAuthService.register).toHaveBeenCalledWith(dto);
    expect(res.cookie).toHaveBeenCalledWith('access_token', authResult.accessToken, mockJwtConfiguration.accessCookieOptions);
    expect(res.cookie).toHaveBeenCalledWith('refresh_token', authResult.refreshToken, mockJwtConfiguration.refreshCookieOptions);
    expect(result).toEqual({ message: 'Registered successfully' });
  });

  it('delegates login to AuthService', async () => {
    const dto = {
      email: 'john@example.com',
      password: 'StrongP@ss123',
    };
    const res = createMockResponse();
    const authResult = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
      user: { userId: 1, email: 'john@example.com', fullName: 'John Doe' },
    };

    mockAuthService.login.mockResolvedValue(authResult);

    const result = await controller.login(dto, res);

    expect(mockAuthService.login).toHaveBeenCalledWith(dto);
    expect(res.cookie).toHaveBeenCalledWith('access_token', authResult.accessToken, mockJwtConfiguration.accessCookieOptions);
    expect(res.cookie).toHaveBeenCalledWith('refresh_token', authResult.refreshToken, mockJwtConfiguration.refreshCookieOptions);
    expect(result).toEqual({ message: 'Logged in successfully' });
  });

  it('delegates refresh to AuthService', async () => {
    const res = createMockResponse();
    const authResult = {
      accessToken: 'access-token',
      refreshToken: 'new-refresh-token',
      user: { userId: 1, email: 'john@example.com', fullName: 'John Doe' },
    };

    mockAuthService.refreshTokens.mockResolvedValue(authResult);

    const result = await controller.refresh('old-refresh-token', res);

    expect(mockAuthService.refreshTokens).toHaveBeenCalledWith('old-refresh-token');
    expect(res.cookie).toHaveBeenCalledWith('access_token', authResult.accessToken, mockJwtConfiguration.accessCookieOptions);
    expect(res.cookie).toHaveBeenCalledWith('refresh_token', authResult.refreshToken, mockJwtConfiguration.refreshCookieOptions);
    expect(result).toEqual({ message: 'Tokens refreshed successfully' });
  });

  it('throws unauthorized error if refresh token is missing', async () => {
    const res = createMockResponse();

    await expect(controller.refresh(undefined, res)).rejects.toThrow(UnauthorizedException);
    expect(mockAuthService.refreshTokens).not.toHaveBeenCalled();
  });

  it('delegates logout to AuthService', async () => {
    const user = { userId: 1, email: 'john@example.com' };
    const res = createMockResponse();

    mockAuthService.logout.mockResolvedValue(undefined);

    const result = await controller.logout(user, res);

    expect(mockAuthService.logout).toHaveBeenCalledWith(user.userId);
    expect(res.clearCookie).toHaveBeenCalledWith('access_token', 
      {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
      }
    );
    expect(res.clearCookie).toHaveBeenCalledWith('refresh_token', 
      {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/auth',
      }
    );
    expect(result).toEqual({ message: 'Logged out successfully' });
  });
});