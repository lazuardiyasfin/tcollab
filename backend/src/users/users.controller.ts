import { Body, Controller, Get, Patch } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { ApiBadRequestResponse, ApiCookieAuth, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { UserResponseDto } from './dto/user-response.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { ActiveUser } from '../auth/interfaces/active-user.interface.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

@ApiTags('Users')
@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) {}

    @Get('me')
    @ApiCookieAuth('access_token')
    @ApiOkResponse({ type: UserResponseDto })
    @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
    getMe(@CurrentUser() user: ActiveUser): Promise<UserResponseDto> {
        return this.usersService.getProfile(user.userId);
    }

    @Patch('me')
    @ApiCookieAuth('access_token')
    @ApiOkResponse({ type: UserResponseDto })
    @ApiBadRequestResponse({ description: 'Invalid profile update payload' })
    @ApiUnauthorizedResponse({ description: 'Missing or invalid access token' })
    updateMe(
        @CurrentUser() user: ActiveUser,
        @Body() dto: UpdateProfileDto,
    ): Promise<UserResponseDto> {
        return this.usersService.updateProfile(user.userId, dto);
    }
}
