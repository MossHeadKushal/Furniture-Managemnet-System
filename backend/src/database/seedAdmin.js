import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { closePool, query, withTransaction } from './pool.js';

const seedAdmin = async () => {
  const fullName = process.env.ADMIN_FULL_NAME?.trim();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const phone = process.env.ADMIN_PHONE?.trim() || null;
  const password = process.env.ADMIN_PASSWORD;

  if (!fullName || !email || !password) {
    throw new Error(
      'Missing required environment variables: ADMIN_FULL_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set.'
    );
  }

  if (password.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
  }

  const roleResult = await query("SELECT id FROM roles WHERE name = 'admin' LIMIT 1");
  if (roleResult.rowCount === 0) {
    throw new Error("Role 'admin' not found. Run migrations first (npm run migrate).");
  }
  const adminRoleId = roleResult.rows[0].id;

  const existing = await query(
    'SELECT id, email, role_id FROM users WHERE LOWER(email) = $1 LIMIT 1',
    [email]
  );

  if (existing.rowCount > 0) {
    console.log(`[Seed Admin] Admin user already exists (${email}, id=${existing.rows[0].id}).`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const created = await withTransaction(async (client) => {
    const res = await client.query(
      `INSERT INTO users (role_id, full_name, email, phone, password_hash, is_active)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING id, full_name, email, phone`,
      [adminRoleId, fullName, email, phone, passwordHash]
    );
    return res.rows[0];
  });

  console.log(`[Seed Admin] Created initial admin: ${created.email} (id=${created.id})`);
};

seedAdmin()
  .then(async () => {
    await closePool();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[Seed Admin Failed]', err.message);
    await closePool();
    process.exit(1);
  });
