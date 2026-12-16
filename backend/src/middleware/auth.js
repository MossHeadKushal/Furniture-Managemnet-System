import { env } from '../config/env.js';
import { query } from '../database/pool.js';
import { AppError } from '../utils/AppError.js';
import { verifyAccessToken } from '../utils/tokens.js';

export const authenticateToken = async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError('Authentication token is required', 401));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AppError('Authentication token is required', 401));
  }

  try {
    const payload = verifyAccessToken(token);
    const userId = Number.parseInt(payload.sub, 10);

    const userRes = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1
       LIMIT 1`,
      [userId]
    );

    if (userRes.rowCount === 0) {
      return next(new AppError('User account no longer exists', 401));
    }

    const user = userRes.rows[0];
    if (!user.is_active) {
      return next(new AppError('User account is deactivated', 403));
    }

    req.user = {
      id: user.id,
      fullName: user.full_name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    };
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Access token has expired', 401));
    }
    return next(new AppError('Invalid access token', 401));
  }
};

export const optionalAuthenticateToken = async (req, _res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const payload = verifyAccessToken(token);
    const userId = Number.parseInt(payload.sub, 10);
    const userRes = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, r.name AS role
       FROM users u
       JOIN roles r ON r.id = u.role_id
       WHERE u.id = $1
       LIMIT 1`,
      [userId]
    );
    if (userRes.rowCount > 0 && userRes.rows[0].is_active) {
      const u = userRes.rows[0];
      req.user = {
        id: u.id,
        fullName: u.full_name,
        email: u.email,
        phone: u.phone,
        role: u.role,
      };
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }
  return next();
};

export const authorizeRoles = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('Forbidden: insufficient permissions', 403));
    }
    return next();
  };
};

export const verifyCsrf = (req, _res, next) => {
  const isAdminPortal = req.headers['x-portal'] === 'admin';
  const csrfCookie = isAdminPortal ? req.cookies?.admin_csrf_token : req.cookies?.csrf_token;
  const csrfHeader = req.headers['x-csrf-token'];

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    return next(new AppError('Invalid or missing CSRF token', 403));
  }

  const origin = req.headers.origin;
  if (origin) {
    const allowedOrigins = [env.customerFrontendUrl, env.adminFrontendUrl].filter(Boolean);
    if (!allowedOrigins.includes(origin)) {
      return next(new AppError('Origin not allowed for cookie request', 403));
    }
  }

  return next();
};

export const requireApprovedBusiness = async (req, _res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401));
  }

  const result = await query(
    'SELECT approval_status FROM business_profiles WHERE user_id = $1 LIMIT 1',
    [req.user.id]
  );

  if (result.rowCount === 0 || result.rows[0].approval_status !== 'approved') {
    return next(
      new AppError('Approved business account required to access wholesale features', 403)
    );
  }

  return next();
};
