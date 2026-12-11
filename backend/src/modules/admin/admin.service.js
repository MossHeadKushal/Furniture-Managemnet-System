import { query, withTransaction } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';

export const listBusinesses = async (statusFilter) => {
  const params = [];
  let whereClause = '';

  if (statusFilter && ['pending', 'approved', 'rejected'].includes(statusFilter)) {
    params.push(statusFilter);
    whereClause = 'WHERE bp.approval_status = $1';
  }

  const res = await query(
    `SELECT bp.*, u.full_name AS owner_name, u.email AS owner_email, u.phone AS owner_phone, r.name AS user_role
     FROM business_profiles bp
     JOIN users u ON u.id = bp.user_id
     JOIN roles r ON r.id = u.role_id
     ${whereClause}
     ORDER BY
       CASE bp.approval_status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END,
       bp.created_at DESC`,
    params
  );

  return res.rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    ownerPhone: row.owner_phone,
    userRole: row.user_role,
    businessName: row.business_name,
    registrationNumber: row.registration_number,
    panNumber: row.pan_number,
    businessAddress: row.business_address,
    contactName: row.contact_name,
    phone: row.phone,
    email: row.email,
    approvalStatus: row.approval_status,
    rejectionReason: row.rejection_reason,
    creditEnabled: row.credit_enabled,
    creditLimit: Number(row.credit_limit || 0),
    outstandingBalance: Number(row.outstanding_balance || 0),
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
  }));
};

export const updateBusinessApproval = async (businessId, adminUserId, { status, rejectionReason }) => {
  const numericId = Number.parseInt(businessId, 10);
  if (Number.isNaN(numericId)) {
    throw new AppError('Invalid business ID', 400);
  }

  return withTransaction(async (client) => {
    const existingRes = await client.query(
      'SELECT id, user_id, approval_status FROM business_profiles WHERE id = $1 LIMIT 1',
      [numericId]
    );

    if (existingRes.rowCount === 0) {
      throw new AppError('Business registration not found', 404);
    }

    const business = existingRes.rows[0];
    const reasonToSave = status === 'rejected' ? rejectionReason || 'Rejected by administrator' : null;

    const updatedRes = await client.query(
      `UPDATE business_profiles
       SET approval_status = $1,
           rejection_reason = $2,
           reviewed_by = $3,
           reviewed_at = NOW(),
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, reasonToSave, adminUserId, numericId]
    );

    if (status === 'approved') {
      const bizRoleRes = await client.query("SELECT id FROM roles WHERE name = 'business' LIMIT 1");
      if (bizRoleRes.rowCount > 0) {
        await client.query('UPDATE users SET role_id = $1, updated_at = NOW() WHERE id = $2', [
          bizRoleRes.rows[0].id,
          business.user_id,
        ]);
      }
    } else if (status === 'rejected') {
      const custRoleRes = await client.query("SELECT id FROM roles WHERE name = 'customer' LIMIT 1");
      if (custRoleRes.rowCount > 0) {
        await client.query('UPDATE users SET role_id = $1, updated_at = NOW() WHERE id = $2', [
          custRoleRes.rows[0].id,
          business.user_id,
        ]);
      }
    }

    const row = updatedRes.rows[0];
    return {
      id: row.id,
      userId: row.user_id,
      businessName: row.business_name,
      approvalStatus: row.approval_status,
      rejectionReason: row.rejection_reason,
      reviewedBy: row.reviewed_by,
      reviewedAt: row.reviewed_at,
    };
  });
};

export const listCustomers = async () => {
  const res = await query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at,
            r.name AS role,
            bp.business_name, bp.approval_status AS business_status
     FROM users u
     JOIN roles r ON r.id = u.role_id
     LEFT JOIN business_profiles bp ON bp.user_id = u.id
     WHERE r.name IN ('customer', 'business')
     ORDER BY u.created_at DESC`
  );

  return res.rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    isActive: row.is_active,
    businessName: row.business_name || null,
    businessStatus: row.business_status || null,
    createdAt: row.created_at,
  }));
};
