export interface AccessTokenPayload {
  sub: number;
  email: string;
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload {
  sub: number;
  jti: string;
  iat?: number;
  exp?: number;
}
