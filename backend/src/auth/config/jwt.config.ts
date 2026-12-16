import { registerAs } from '@nestjs/config';
import type { JwtSignOptions } from '@nestjs/jwt';
import { CookieOptions } from 'express';

export default registerAs('jwt', () => {
  const isProd = process.env.NODE_ENV === 'production';

  const baseCookieOptions: CookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  };

  return {
    secret: process.env.JWT_ACCESS_SECRET!,
    signOptions: {
      expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN ?? '15m') as JwtSignOptions['expiresIn'],
    },
    refreshSecret: process.env.JWT_REFRESH_SECRET!,
    refreshExpiresIn: (process.env.JWT_REFRESH_EXPIRES_IN ?? '7d') as JwtSignOptions['expiresIn'],

    accessCookieOptions: {
      ...baseCookieOptions,
      maxAge: Number(process.env.JWT_ACCESS_COOKIE_MAX_AGE) || 15 * 60 * 1000,
    } satisfies CookieOptions,

    refreshCookieOptions: {
      ...baseCookieOptions,
      path: '/api/auth',
      maxAge: Number(process.env.JWT_REFRESH_COOKIE_MAX_AGE) || 7 * 24 * 60 * 60 * 1000,
    } satisfies CookieOptions,
  };
});