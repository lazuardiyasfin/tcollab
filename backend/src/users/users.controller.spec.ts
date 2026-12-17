import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

describe('UsersController', () => {
  let controller: UsersController;

  const mockUsersService = {
    getProfile: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('delegates getMe to UsersService', async () => {
    const user = { userId: 1, email: 'john@example.com' };
    mockUsersService.getProfile.mockResolvedValue({
      id: 1,
      email: 'john@example.com',
      fullName: 'John Doe',
      profilePicturePath: '/profile-picture.jpg',
      bio: 'Software developer with 5 years of experience',
      phoneNumber: '+1 123-456-7890',
      skills: ['JavaScript', 'TypeScript'],
      socialLinks: { linkedin: 'https://linkedin.com/in/johndoe' },
      isOpenToTeam: true,
    });

    const result = await controller.getMe(user);

    expect(mockUsersService.getProfile).toHaveBeenCalledWith(1);
    expect(result).toEqual({
      id: 1,
      email: 'john@example.com',
      fullName: 'John Doe',
      profilePicturePath: '/profile-picture.jpg',
      bio: 'Software developer with 5 years of experience',
      phoneNumber: '+1 123-456-7890',
      skills: ['JavaScript', 'TypeScript'],
      socialLinks: { linkedin: 'https://linkedin.com/in/johndoe' },
      isOpenToTeam: true,
    });
  });
});
