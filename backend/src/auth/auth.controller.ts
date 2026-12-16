import { Body, Controller, Cookies, HttpCode, HttpStatus, Inject, Post, Res, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { ApiConflictResponse, ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { LoginDto } from './dto/login.dto.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { ActiveUser } from './interfaces/active-user.interface.js';
import { Public } from './decorators/public.decorator.js';
import type { Response } from 'express';
import jwtConfig from './config/jwt.config.js';
import type { ConfigType } from '@nestjs/config';
import { MessageResponseDto } from '../common/dto/message-response.dto.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
        @Inject(jwtConfig.KEY)
        private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
    ) { }

    private setAuthCookies(
        res: Response, 
        tokens: { accessToken: string; refreshToken: string }
    ) {
        res.cookie('access_token', tokens.accessToken, this.jwtConfiguration.accessCookieOptions);
        res.cookie('refresh_token', tokens.refreshToken, this.jwtConfiguration.refreshCookieOptions);
    }

    @Public()
    @Post('register')
    @ApiCreatedResponse({ type: MessageResponseDto })
    @ApiConflictResponse({ description: 'Email already in use' })
    async register(
        @Body() dto: RegisterDto,
        @Res({ passthrough: true }) res: Response,
    ): Promise<MessageResponseDto> {
        const tokens = await this.authService.register(dto);
        this.setAuthCookies(res, tokens);

        return { message: 'Registered successfully' };
    }

    @Public()
    @Post('login')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({ type: MessageResponseDto })
    async login(
        @Body() dto: LoginDto,
        @Res({ passthrough: true }) res: Response,
    ): Promise<MessageResponseDto> {
        const tokens = await this.authService.login(dto);

        this.setAuthCookies(res, tokens);

        return { message: 'Logged in successfully' };
    }

    @Public()
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({ type: MessageResponseDto })
    async refresh(
        @Cookies('refresh_token') oldRefreshToken: string | undefined,
        @Res({ passthrough: true }) res: Response,
    ): Promise<MessageResponseDto> {
        if (!oldRefreshToken) {
            throw new UnauthorizedException('Missing refresh token');
        }

        const tokens = await this.authService.refreshTokens(oldRefreshToken);

        this.setAuthCookies(res, tokens);

        return { message: 'Tokens refreshed successfully' };
    }

    @Post('logout')
    @ApiCookieAuth('access_token')
    @HttpCode(HttpStatus.OK)
    @ApiOkResponse({
        type: MessageResponseDto,
    })
    @ApiUnauthorizedResponse({
        description: 'Missing or invalid access token'
    })
    async logout(
        @CurrentUser() user: ActiveUser,
        @Res({ passthrough: true }) res: Response,
    ): Promise<MessageResponseDto> {
        await this.authService.logout(user.userId);

        const { maxAge: _accessMaxAge, ...clearAccessOptions } = this.jwtConfiguration.accessCookieOptions;
        const { maxAge: _refreshMaxAge, ...clearRefreshOptions } = this.jwtConfiguration.refreshCookieOptions;

        res.clearCookie('access_token', clearAccessOptions);
        res.clearCookie('refresh_token', clearRefreshOptions);

        return { message: 'Logged out successfully' };
    }
}
