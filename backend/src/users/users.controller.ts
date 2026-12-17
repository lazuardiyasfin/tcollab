import { Controller, Get } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { ApiCookieAuth, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { UserResponseDto } from './dto/user-response.dto.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { ActiveUser } from '../auth/interfaces/active-user.interface.js';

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
}
