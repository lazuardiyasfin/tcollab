import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController', () => {
  let controller: AuthController;

  const mockAuthService = {
    register: vi.fn(),
    login: vi.fn(),
    refreshTokens: vi.fn(),
    logout: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: mockAuthService,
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

    const tokens = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    };

    mockAuthService.register.mockResolvedValue(tokens);

    const result = await controller.register(dto);

    expect(mockAuthService.register).toHaveBeenCalledWith(dto);
    expect(result).toEqual(tokens);
  });

  it('delegates login to AuthService', async () => {
    const dto = { 
      email: 'john@example.com',
      password: 'StrongP@ss123',
    };

    const tokens = {
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    };

    mockAuthService.login.mockResolvedValue(tokens);

    const result = await controller.login(dto);

    expect(mockAuthService.login).toHaveBeenCalledWith(dto);
    expect(result).toEqual(tokens);
  });

  it('delegates refresh to AuthService', async () => {
    const dto = { 
      refreshToken: 'refresh-token',
    };

    const tokens = {
      accessToken: 'access-token',
      refreshToken: 'new-refresh-token',
    };

    mockAuthService.refreshTokens.mockResolvedValue(tokens);

    const result = await controller.refresh(dto);

    expect(mockAuthService.refreshTokens).toHaveBeenCalledWith(dto);
    expect(result).toEqual(tokens);
  });

  it('delegates logout to AuthService', async () => {
    const user = { userId: 1, email: 'john@example.com' };

    mockAuthService.logout.mockResolvedValue(undefined);

    await controller.logout(user);

    expect(mockAuthService.logout).toHaveBeenCalledWith(user.userId);
  });
});