import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';

const formatAddress = (row) => ({
  id: row.id,
  userId: row.user_id,
  label: row.label,
  recipientName: row.recipient_name,
  phone: row.phone,
  province: row.province,
  city: row.city,
  streetAddress: row.street_address,
  postalCode: row.postal_code,
  isDefault: row.is_default,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const listAddresses = async (userId) => {
  const res = await query(
    'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, id DESC',
    [userId]
  );
  return res.rows.map(formatAddress);
};

export const createAddress = async (userId, payload) => {
  return withTransaction(async (client) => {
    const countRes = await client.query(
      'SELECT COUNT(*)::int AS cnt FROM addresses WHERE user_id = $1',
      [userId]
    );
    const isFirst = countRes.rows[0].cnt === 0;
    const makeDefault = Boolean(payload.isDefault || isFirst);

    if (makeDefault) {
      await client.query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1', [userId]);
    }

    const res = await client.query(
      `INSERT INTO addresses (
         user_id, label, recipient_name, phone, province, city, street_address, postal_code, is_default
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        userId,
        payload.label || 'Home',
        payload.recipientName,
        payload.phone,
        payload.province ?? null,
        payload.city,
        payload.streetAddress,
        payload.postalCode ?? null,
        makeDefault,
      ]
    );

    return formatAddress(res.rows[0]);
  });
};

export const updateAddress = async (userId, addressId, payload) => {
  const numericId = Number.parseInt(addressId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid address ID', 400);
  }

  return withTransaction(async (client) => {
    const existingRes = await client.query(
      'SELECT * FROM addresses WHERE id = $1 AND user_id = $2 LIMIT 1',
      [numericId, userId]
    );
    if (existingRes.rowCount === 0) {
      throw new AppError('Address not found', 404);
    }

    if (payload.isDefault) {
      await client.query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1', [userId]);
    }

    const res = await client.query(
      `UPDATE addresses
       SET label = $1,
           recipient_name = $2,
           phone = $3,
           province = $4,
           city = $5,
           street_address = $6,
           postal_code = $7,
           is_default = $8,
           updated_at = NOW()
       WHERE id = $9 AND user_id = $10
       RETURNING *`,
      [
        payload.label || 'Home',
        payload.recipientName,
        payload.phone,
        payload.province ?? null,
        payload.city,
        payload.streetAddress,
        payload.postalCode ?? null,
        Boolean(payload.isDefault),
        numericId,
        userId,
      ]
    );

    return formatAddress(res.rows[0]);
  });
};

export const deleteAddress = async (userId, addressId) => {
  const numericId = Number.parseInt(addressId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid address ID', 400);
  }

  const res = await query('DELETE FROM addresses WHERE id = $1 AND user_id = $2 RETURNING id', [
    numericId,
    userId,
  ]);
  if (res.rowCount === 0) {
    throw new AppError('Address not found', 404);
  }
};
