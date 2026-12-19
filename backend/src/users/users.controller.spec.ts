import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

describe('UsersController', () => {
  let controller: UsersController;

  const mockUsersService = {
    getProfile: vi.fn(),
    updateProfile: vi.fn(),
    updateProfilePicture: vi.fn(),
    deleteProfilePicture: vi.fn(),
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

  it('delegates updateMe to UsersService', async () => {
    const user = { userId: 1, email: 'john@example.com' };
    const dto = {
      fullName: 'John Doe Updated',
      bio: 'Updated bio',
      isOpenToTeam: true,
    };
    const updatedProfile = {
      id: 1,
      email: 'john@example.com',
      fullName: 'John Doe Updated',
      profilePicturePath: '/profile-picture.jpg',
      bio: 'Updated bio',
      phoneNumber: '+1 123-456-7890',
      skills: ['JavaScript', 'TypeScript'],
      socialLinks: { linkedin: 'https://linkedin.com/in/johndoe' },
      isOpenToTeam: true,
    };

    mockUsersService.updateProfile.mockResolvedValue(updatedProfile);

    const result = await controller.updateMe(user, dto);

    expect(mockUsersService.updateProfile).toHaveBeenCalledWith(1, dto);
    expect(result).toEqual(updatedProfile);
  });

  it('delegates uploadAvatar to UsersService', async () => {
    const user = { userId: 1, email: 'john@example.com' };
    const file = {
      originalname: 'avatar.png',
      mimetype: 'image/png',
      buffer: Buffer.from('fake-image-data'),
    } as Express.Multer.File;

    const updatedProfile = {
      id: 1,
      email: 'john@example.com',
      fullName: 'John Doe',
      profilePicturePath: '/new-profile-picture.jpg',
      bio: 'Software developer with 5 years of experience',
      phoneNumber: '+1 123-456-7890',
      skills: ['JavaScript', 'TypeScript'],
      socialLinks: { linkedin: 'https://linkedin.com/in/johndoe' },
      isOpenToTeam: true,
    };

    mockUsersService.updateProfilePicture.mockResolvedValue(updatedProfile);

    const result = await controller.uploadAvatar(user, file);

    expect(mockUsersService.updateProfilePicture).toHaveBeenCalledWith(1, file.buffer);
    expect(result).toEqual(updatedProfile);
  });

  it('delegates deleteAvatar to UsersService', async () => {
    const user = { userId: 1, email: 'john@example.com' };
    const updatedProfile = {
      id: 1,
      email: 'john@example.com',
      fullName: 'John Doe',
      profilePicturePath: null,
      bio: 'Software developer with 5 years of experience',
      phoneNumber: '+1 123-456-7890',
      skills: ['JavaScript', 'TypeScript'],
      socialLinks: { linkedin: 'https://linkedin.com/in/johndoe' },
      isOpenToTeam: true,
    };

    mockUsersService.deleteProfilePicture.mockResolvedValue(updatedProfile);

    const result = await controller.deleteAvatar(user);

    expect(mockUsersService.deleteProfilePicture).toHaveBeenCalledWith(1);
    expect(result).toEqual(updatedProfile);
  }); 
});