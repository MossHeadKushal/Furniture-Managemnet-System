import { env } from '../../config/env.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';
import { generateCsrfToken } from '../../utils/tokens.js';
import * as authService from './auth.service.js';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const getCookieNames = (req) => {
  const isAdminPortal = req.get('x-portal') === 'admin';
  return {
    refreshCookie: isAdminPortal ? 'admin_refresh_token' : 'refresh_token',
    csrfCookie: isAdminPortal ? 'admin_csrf_token' : 'csrf_token',
  };
};

const setAuthCookies = (req, res, refreshToken) => {
  const isProd = env.nodeEnv === 'production';
  const csrfToken = generateCsrfToken();
  const { refreshCookie, csrfCookie } = getCookieNames(req);

  res.cookie(refreshCookie, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
    maxAge: SEVEN_DAYS_MS,
  });

  res.cookie(csrfCookie, csrfToken, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: SEVEN_DAYS_MS,
  });

  return csrfToken;
};

const clearAuthCookies = (req, res) => {
  const isProd = env.nodeEnv === 'production';
  const { refreshCookie, csrfCookie } = getCookieNames(req);

  res.clearCookie(refreshCookie, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/v1/auth',
  });

  res.clearCookie(csrfCookie, {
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
  const csrfToken = setAuthCookies(req, res, refreshToken);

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
  const csrfToken = setAuthCookies(req, res, refreshToken);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login successful',
    data: { user, accessToken, csrfToken },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshCookie } = getCookieNames(req);
  const rawRefreshToken = req.cookies?.[refreshCookie];
  const { user, accessToken, refreshToken } = await authService.rotateRefreshToken(
    rawRefreshToken,
    getRequestMeta(req)
  );
  const csrfToken = setAuthCookies(req, res, refreshToken);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Token refreshed',
    data: { user, accessToken, csrfToken },
  });
});

export const logout = asyncHandler(async (req, res) => {
  const { refreshCookie } = getCookieNames(req);
  const rawRefreshToken = req.cookies?.[refreshCookie];
  await authService.logoutUser(rawRefreshToken);
  clearAuthCookies(req, res);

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

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.requestPasswordReset(req.body.identifier);

  return sendSuccess(res, {
    statusCode: 200,
    message:
      'If an account matches that email or phone number, a password reset request has been logged for support/delivery.',
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPasswordWithToken(req.body);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password has been reset successfully. Please sign in with your new password.',
  });
});
