import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service.js';
import { RegisterDto } from './dto/register.dto.js';
import bcrypt from 'bcryptjs';
import jwtConfig from '../config/jwt.config.js';
import type { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import type { AccessTokenPayload, RefreshTokenPayload } from './interfaces/jwt-payload.interface.js';
import { AuthResponseDto } from './dto/auth-response.dto.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        @Inject(jwtConfig.KEY)
        private readonly jwtConfiguration: ConfigType<typeof jwtConfig>,
        private readonly jwtService: JwtService,
    ) {}

    private async generateTokens(userId: number, email: string) {
        const [access, refresh] = await Promise.all([
            this.jwtService.signAsync<AccessTokenPayload>(
                { sub: userId, email },
                {
                    secret: this.jwtConfiguration.accessSecret,
                    expiresIn: this.jwtConfiguration.accessExpiresIn,
                },
            ),
            this.jwtService.signAsync<RefreshTokenPayload>(
                { sub: userId, jti: randomUUID() },
                {
                    secret: this.jwtConfiguration.refreshSecret,
                    expiresIn: this.jwtConfiguration.refreshExpiresIn,
                },
            ),
        ]);

        return { access, refresh };        
    }

    private hashToken(token: string): string {
        return createHash('sha256').update(token).digest('hex');
    }

    private verifyTokenHash(token: string, storedHash: string): boolean {
        const incomingBuffer = Buffer.from(this.hashToken(token), 'hex');
        const storedBuffer = Buffer.from(storedHash, 'hex');

        return (
            incomingBuffer.length === storedBuffer.length &&
            timingSafeEqual(incomingBuffer, storedBuffer)
        );
    }

    private async updateRefreshToken(userId: number, refreshToken: string) {
        const refreshTokenHash = this.hashToken(refreshToken);
        await this.usersService.updateRefreshToken(userId, refreshTokenHash);
    }

    private buildAuthResponse(
        tokens: { access: string; refresh: string},
        user: UserResponseDto,
    ): AuthResponseDto {
        return { 
            accessToken: tokens.access,
            refreshToken: tokens.refresh,
            user: {
                id: user.id,
                email: user.email,
                fullName: user.fullName,
            },
        };
    }

    async register(data: RegisterDto): Promise<AuthResponseDto> {
        const passwordHash = await bcrypt.hash(data.password, 10);

        const user = await this.usersService.create({
            email: data.email,
            passwordHash,
            fullName: data.fullName,
        }); 

        const tokens = await this.generateTokens(user.id, user.email);
        await this.updateRefreshToken(user.id, tokens.refresh);

        return this.buildAuthResponse(tokens, user);
    }

    async login(data: LoginDto): Promise<AuthResponseDto> {
        const rawUser = await this.usersService.findRawByEmail(data.email);

        if (!rawUser || !(await bcrypt.compare(data.password, rawUser.passwordHash))) {
            throw new UnauthorizedException('Invalid email or password');
        }

        const tokens = await this.generateTokens(rawUser.id, rawUser.email);
        await this.updateRefreshToken(rawUser.id, tokens.refresh);
        
        return this.buildAuthResponse(tokens, rawUser);
    }

    async refreshTokens(data: RefreshTokenDto): Promise<AuthResponseDto> {
        let payload: RefreshTokenPayload;
        try {
            payload = await this.jwtService.verifyAsync<RefreshTokenPayload>(
                data.refreshToken,
                {
                    secret: this.jwtConfiguration.refreshSecret,
                },
            );
        } catch {
            throw new UnauthorizedException('Invalid or expired refresh token');
        }

        const rawUser = await this.usersService.findRawById(payload.sub);
        if (!rawUser?.refreshTokenHash) {
            throw new UnauthorizedException('Access denied');
        }

        if (!this.verifyTokenHash(data.refreshToken, rawUser.refreshTokenHash)) {
            await this.usersService.updateRefreshToken(rawUser.id, null);
            throw new UnauthorizedException('Invalid refresh token');
        }

        const tokens = await this.generateTokens(rawUser.id, rawUser.email);
        await this.updateRefreshToken(rawUser.id, tokens.refresh);

        return this.buildAuthResponse(tokens, rawUser);
    }

    async logout(userId: number): Promise<void> {
        await this.usersService.updateRefreshToken(userId, null);
    }
}
