import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';
import { ApiBearerAuth, ApiConflictResponse, ApiCreatedResponse, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { ActiveUser } from './interfaces/active-user.interface.js';
import { Public } from './decorators/public.decorator.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Public()
    @Post('register')
    @ApiCreatedResponse({ type: AuthResponseDto })
    @ApiConflictResponse({ description: 'Email already in use' })
    register(@Body() dto: RegisterDto): Promise<AuthResponseDto> {
        return this.authService.register(dto);
    }

    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({ type: AuthResponseDto })
    login(@Body() dto: LoginDto): Promise<AuthResponseDto> {
        return this.authService.login(dto);
    }

    @Public()
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({ type: AuthResponseDto })
    refresh(@Body() dto: RefreshTokenDto): Promise<AuthResponseDto> {
        return this.authService.refreshTokens(dto);
    }

    @Post('logout') 
    @ApiBearerAuth()
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({
        description: 'Logged out successfully',
        schema: {
            type: 'object',
            properties: {
                message: { type: 'string', example: 'Logged out successfully'},
            }
        }
    })
    @ApiUnauthorizedResponse({
        description: 'Missing or invalid access token'
    })
    async logout(@CurrentUser() user: ActiveUser) {
        await this.authService.logout(user.userId);
        return { message: 'Logged out successfully' };
    }
}
