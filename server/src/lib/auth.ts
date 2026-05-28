import jwt, { type SignOptions } from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import type { Response } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'change-me-please-32-bytes-minimum-secret-key';
const JWT_EXPIRES_IN: SignOptions['expiresIn'] = '2h';
const COOKIE_NAME = 'horahora_token';
const COOKIE_MAX_AGE_MS = 2 * 60 * 60 * 1000;
export const REFRESH_THRESHOLD_MS = 30 * 60 * 1000;

export type JwtPayload = {
  sub: string;
  role: 'ADMIN' | 'COLLABORATOR';
  iat: number;
  exp: number;
};

export function signToken(userId: string, role: 'ADMIN' | 'COLLABORATOR'): string {
  return jwt.sign({ sub: userId, role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}

export function setAuthCookie(res: Response, token: string) {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: COOKIE_MAX_AGE_MS,
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export { COOKIE_NAME };

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
