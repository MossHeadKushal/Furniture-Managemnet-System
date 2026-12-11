import { env } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { generateCsrfToken } from '../../utils/tokens.js';
import * as authService from './auth.service.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const setAuthCookies = (res, refreshToken) => {
  const isProd = env.nodeEnv === 'production';
  const csrfToken = generateCsrfToken();

  res.cookie('refresh_token', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: SEVEN_DAYS_MS,
  });

  res.cookie('csrf_token', csrfToken, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: SEVEN_DAYS_MS,
  });

  return csrfToken;
};

const clearAuthCookies = (res) => {
  const isProd = env.nodeEnv === 'production';

  res.clearCookie('refresh_token', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
  });

  res.clearCookie('csrf_token', {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
  });
};

const getRequestMeta = (req) => ({
  userAgent: req.get('user-agent') || null,
  ipAddress: req.ip || null,
});

export const register = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.registerCustomer(
    req.body,
    getRequestMeta(req)
  );
  const csrfToken = setAuthCookies(res, refreshToken);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Customer registered successfully',
    data: { user, accessToken, csrfToken },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken } = await authService.loginUser(
    req.body,
    getRequestMeta(req)
  );
  const csrfToken = setAuthCookies(res, refreshToken);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful',
    data: { user, accessToken, csrfToken },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.refresh_token;
  const { user, accessToken, refreshToken } = await authService.rotateRefreshToken(
    rawRefreshToken,
    getRequestMeta(req)
  );
  const csrfToken = setAuthCookies(res, refreshToken);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Token refreshed',
    data: { user, accessToken, csrfToken },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.refresh_token;
  await authService.logoutUser(rawRefreshToken);
  clearAuthCookies(res);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully',
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Current user fetched',
    data: { user },
  });
});
