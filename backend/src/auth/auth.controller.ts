import { Body, Controller, Cookies, HttpCode, HttpStatus, Post, Res, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { ApiConflictResponse, ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiTags, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { LoginDto } from './dto/login.dto.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { ActiveUser } from './interfaces/active-user.interface.js';
import { Public } from './decorators/public.decorator.js';
import type { CookieOptions, Response } from 'express';
import { MessageResponseDto } from '../common/dto/message-response.dto.js';
import { env } from '../config/env.js';

const isProd = env.NODE_ENV === 'production';

const baseCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
};

const clearAccessOptions: CookieOptions = {
    ...baseCookieOptions,
};

const clearRefreshOptions: CookieOptions = {
    ...baseCookieOptions,
    path: '/api/auth',
};

const accessCookieOptions: CookieOptions = {
    ...clearAccessOptions,
    maxAge: env.JWT_ACCESS_COOKIE_MAX_AGE,
};

const refreshCookieOptions: CookieOptions = {
    ...clearRefreshOptions,
    maxAge: env.JWT_REFRESH_COOKIE_MAX_AGE,
};


@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
    ) { }

    private setAuthCookies(
        res: Response,
        tokens: { accessToken: string; refreshToken: string },
    ) {
        res.cookie('access_token', tokens.accessToken, accessCookieOptions);
        res.cookie('refresh_token', tokens.refreshToken, refreshCookieOptions);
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

        res.clearCookie('access_token', clearAccessOptions);
        res.clearCookie('refresh_token', clearRefreshOptions);

        return { message: 'Logged out successfully' };
    }
}
