import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';

export const getUserProfile = async (userId) => {
  const res = await query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at, u.updated_at,
            r.name AS role,
            cp.date_of_birth, cp.preferred_contact, cp.notes,
            bp.approval_status AS business_status
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN customer_profiles cp ON cp.user_id = u.id
     LEFT JOIN business_profiles bp ON bp.user_id = u.id
     WHERE u.id = $1
     LIMIT 1`,
    [userId]
  );

  if (res.rowCount === 0) {
    throw new AppError('User not found', 404);
  }

  const row = res.rows[0];
  const addressesRes = await query(
    `SELECT id, label, recipient_name, phone, province, city, street_address, postal_code, is_default
     FROM addresses
     WHERE user_id = $1
     ORDER BY is_default DESC, id ASC`,
    [userId]
  );

  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    isActive: row.is_active,
    preferredContact: row.preferred_contact || 'phone',
    dateOfBirth: row.date_of_birth,
    businessStatus: row.business_status || null,
    addresses: addressesRes.rows,
    createdAt: row.created_at,
  };
};

export const updateUserProfile = async (userId, payload) => {
  const existingRes = await query(
    'SELECT id, email, phone, password_hash FROM users WHERE id = $1 LIMIT 1',
    [userId]
  );

  if (existingRes.rowCount === 0) {
    throw new AppError('User not found', 404);
  }

  const existing = existingRes.rows[0];
  const nextEmail =
    payload.email !== undefined ? (payload.email ? payload.email.toLowerCase() : null) : existing.email;
  const nextPhone =
    payload.phone !== undefined ? (payload.phone ? payload.phone : null) : existing.phone;

  if (!nextEmail && !nextPhone) {
    throw new AppError('At least one of email or phone must remain set', 400);
  }

  if (nextEmail && nextEmail !== existing.email) {
    const dup = await query('SELECT id FROM users WHERE LOWER(email) = $1 AND id <> $2 LIMIT 1', [
      nextEmail,
      userId,
    ]);
    if (dup.rowCount > 0) {
      throw new AppError('Email is already in use', 409);
    }
  }

  if (nextPhone && nextPhone !== existing.phone) {
    const dup = await query('SELECT id FROM users WHERE phone = $1 AND id <> $2 LIMIT 1', [
      nextPhone,
      userId,
    ]);
    if (dup.rowCount > 0) {
      throw new AppError('Phone number is already in use', 409);
    }
  }

  let nextPasswordHash = existing.password_hash;
  if (payload.newPassword) {
    const matches = await bcrypt.compare(payload.currentPassword, existing.password_hash);
    if (!matches) {
      throw new AppError('Current password is incorrect', 400);
    }
    nextPasswordHash = await bcrypt.hash(payload.newPassword, 12);
  }

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE users
       SET full_name = COALESCE($1, full_name),
           email = $2,
           phone = $3,
           password_hash = $4,
           updated_at = NOW()
       WHERE id = $5`,
      [payload.fullName || null, nextEmail, nextPhone, nextPasswordHash, userId]
    );

    if (payload.preferredContact !== undefined || payload.dateOfBirth !== undefined) {
      await client.query(
        `INSERT INTO customer_profiles (user_id, preferred_contact, date_of_birth)
         VALUES ($1, COALESCE($2, 'phone'), $3)
         ON CONFLICT (user_id) DO UPDATE
         SET preferred_contact = COALESCE($2, customer_profiles.preferred_contact),
             date_of_birth = COALESCE($3, customer_profiles.date_of_birth),
             updated_at = NOW()`,
        [userId, payload.preferredContact || null, payload.dateOfBirth || null]
      );
    }
  });

  return getUserProfile(userId);
};
