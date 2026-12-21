import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { query, withTransaction } from '../../database/pool.js';
import { sendPasswordResetNotification } from '../../services/notificationService.js';
import { AppError } from '../../utils/AppError.js';
import {
  getRefreshExpiryDate,
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../../utils/tokens.js';

const formatUserRow = (row) => ({
  id: row.id,
  fullName: row.full_name,
  email: row.email,
  phone: row.phone,
  role: row.role,
  isActive: row.is_active,
  createdAt: row.created_at,
  businessStatus: row.business_status || null,
});

const issueSessionTokens = async (client, user, meta = {}) => {
  const accessToken = signAccessToken({ userId: user.id, role: user.role });
  const refreshToken = signRefreshToken({ userId: user.id });
  const tokenHash = hashToken(refreshToken);
  const expiresAt = getRefreshExpiryDate();

  await client.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address)
     VALUES ($1, $2, $3, $4, $5)`,
    [user.id, tokenHash, expiresAt, meta.userAgent || null, meta.ipAddress || null]
  );

  return { accessToken, refreshToken };
};

export const registerCustomer = async ({ fullName, email, phone, password }, meta = {}) => {
  const normalizedEmail = email ? email.trim().toLowerCase() : null;
  const normalizedPhone = phone ? phone.trim() : null;

  if (!normalizedEmail && !normalizedPhone) {
    throw new AppError('Either email or phone number is required', 400);
  }

  if (normalizedEmail) {
    const emailCheck = await query('SELECT id FROM users WHERE LOWER(email) = $1 LIMIT 1', [
      normalizedEmail,
    ]);
    if (emailCheck.rowCount > 0) {
      throw new AppError('An account with this email already exists', 409);
    }
  }

  if (normalizedPhone) {
    const phoneCheck = await query('SELECT id FROM users WHERE phone = $1 LIMIT 1', [
      normalizedPhone,
    ]);
    if (phoneCheck.rowCount > 0) {
      throw new AppError('An account with this phone number already exists', 409);
    }
  }

  const roleRes = await query("SELECT id, name FROM roles WHERE name = 'customer' LIMIT 1");
  if (roleRes.rowCount === 0) {
    throw new AppError('Customer role is not configured', 500);
  }
  const customerRole = roleRes.rows[0];
  const passwordHash = await bcrypt.hash(password, 12);

  return withTransaction(async (client) => {
    const userRes = await client.query(
      `INSERT INTO users (role_id, full_name, email, phone, password_hash, is_active)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING id, full_name, email, phone, is_active, created_at`,
      [customerRole.id, fullName, normalizedEmail, normalizedPhone, passwordHash]
    );

    const createdUser = { ...userRes.rows[0], role: customerRole.name };

    await client.query('INSERT INTO customer_profiles (user_id) VALUES ($1)', [createdUser.id]);

    const tokens = await issueSessionTokens(client, createdUser, meta);

    return {
      user: formatUserRow(createdUser),
      ...tokens,
    };
  });
};

export const loginUser = async ({ identifier, password }, meta = {}) => {
  const trimmed = identifier.trim();
  const isEmail = trimmed.includes('@');

  const userRes = await query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.password_hash, u.is_active, u.created_at,
            r.name AS role, bp.approval_status AS business_status
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN business_profiles bp ON bp.user_id = u.id
     WHERE ${isEmail ? 'LOWER(u.email) = LOWER($1)' : 'u.phone = $1'}
     LIMIT 1`,
    [trimmed]
  );

  if (userRes.rowCount === 0) {
    throw new AppError('Invalid credentials', 401);
  }

  const userRow = userRes.rows[0];
  if (!userRow.is_active) {
    throw new AppError('Account is deactivated', 403);
  }

  const passwordMatches = await bcrypt.compare(password, userRow.password_hash);
  if (!passwordMatches) {
    throw new AppError('Invalid credentials', 401);
  }

  const tokens = await withTransaction((client) => issueSessionTokens(client, userRow, meta));

  return {
    user: formatUserRow(userRow),
    ...tokens,
  };
};

export const rotateRefreshToken = async (rawRefreshToken, meta = {}) => {
  if (!rawRefreshToken) {
    throw new AppError('Refresh token is missing', 401);
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError('Invalid or expired refresh token', 401);
  }

  const oldTokenHash = hashToken(rawRefreshToken);

  const tokenRes = await query(
    `SELECT rt.id, rt.user_id, rt.expires_at, rt.revoked_at,
            u.full_name, u.email, u.phone, u.is_active, u.created_at,
            r.name AS role, bp.approval_status AS business_status
     FROM refresh_tokens rt
     JOIN users u ON u.id = rt.user_id
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN business_profiles bp ON bp.user_id = u.id
     WHERE rt.token_hash = $1
     LIMIT 1`,
    [oldTokenHash]
  );

  if (tokenRes.rowCount === 0) {
    throw new AppError('Refresh token not recognized', 401);
  }

  const record = tokenRes.rows[0];

  // Reuse detection: if a revoked token is presented again, revoke all active tokens for this user
  if (record.revoked_at) {
    await query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
      [record.user_id]
    );
    throw new AppError('Refresh token has been revoked', 401);
  }

  if (new Date(record.expires_at) <= new Date()) {
    throw new AppError('Refresh token has expired', 401);
  }

  if (!record.is_active || String(record.user_id) !== String(decoded.sub)) {
    throw new AppError('Account unavailable', 401);
  }

  return withTransaction(async (client) => {
    const newAccessToken = signAccessToken({ userId: record.user_id, role: record.role });
    const newRefreshToken = signRefreshToken({ userId: record.user_id });
    const newHash = hashToken(newRefreshToken);
    const expiresAt = getRefreshExpiryDate();

    await client.query(
      `UPDATE refresh_tokens
       SET revoked_at = NOW(), replaced_by_token_hash = $1
       WHERE id = $2`,
      [newHash, record.id]
    );

    await client.query(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at, user_agent, ip_address)
       VALUES ($1, $2, $3, $4, $5)`,
      [record.user_id, newHash, expiresAt, meta.userAgent || null, meta.ipAddress || null]
    );

    return {
      user: formatUserRow({ ...record, id: record.user_id }),
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  });
};

export const logoutUser = async (rawRefreshToken) => {
  if (!rawRefreshToken) {
    return;
  }
  const tokenHash = hashToken(rawRefreshToken);
  await query(
    'UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL',
    [tokenHash]
  );
};

export const getCurrentUser = async (userId) => {
  const res = await query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at,
            r.name AS role, bp.approval_status AS business_status
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN business_profiles bp ON bp.user_id = u.id
     WHERE u.id = $1
     LIMIT 1`,
    [userId]
  );

  if (res.rowCount === 0) {
    throw new AppError('User not found', 404);
  }

  return formatUserRow(res.rows[0]);
};

export const requestPasswordReset = async (identifier) => {
  const clean = identifier.trim();
  const res = await query(
    `SELECT id, full_name, email, phone, is_active
     FROM users
     WHERE LOWER(email) = LOWER($1) OR phone = $1
     LIMIT 1`,
    [clean]
  );

  if (res.rowCount === 0 || !res.rows[0].is_active) {
    return { requested: true };
  }

  const user = res.rows[0];
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await query(
    `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
     VALUES ($1, $2, $3)`,
    [user.id, tokenHash, expiresAt]
  );

  const resetUrl = `${env.customerFrontendUrl}/reset-password?token=${rawToken}`;
  await sendPasswordResetNotification({ user, resetUrl });

  return { requested: true };
};

export const resetPasswordWithToken = async ({ token, newPassword }) => {
  const tokenHash = hashToken(token);

  return withTransaction(async (client) => {
    const tokenRes = await client.query(
      `SELECT id, user_id
       FROM password_reset_tokens
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [tokenHash]
    );

    if (tokenRes.rowCount === 0) {
      throw new AppError('Reset token is invalid or has expired', 400);
    }

    const row = tokenRes.rows[0];
    const passwordHash = await bcrypt.hash(newPassword, 12);

    await client.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [
      passwordHash,
      row.user_id,
    ]);
    await client.query('UPDATE password_reset_tokens SET used_at = NOW() WHERE id = $1', [
      row.id,
    ]);
    await client.query(
      'UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL',
      [row.user_id]
    );

    return { reset: true };
  });
};
