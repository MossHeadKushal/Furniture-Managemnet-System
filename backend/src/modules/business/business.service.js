import { query } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';

const formatBusinessProfile = (row) => ({
  id: row.id,
  userId: row.user_id,
  businessName: row.business_name,
  registrationNumber: row.registration_number,
  panNumber: row.pan_number,
  businessAddress: row.business_address,
  contactName: row.contact_name,
  phone: row.phone,
  email: row.email,
  approvalStatus: row.approval_status,
  rejectionReason: row.rejection_reason,
  reviewedBy: row.reviewed_by,
  reviewedAt: row.reviewed_at,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const registerBusiness = async (userId, payload) => {
  const existingForUser = await query(
    'SELECT id, approval_status FROM business_profiles WHERE user_id = $1 LIMIT 1',
    [userId]
  );

  if (existingForUser.rowCount > 0) {
    throw new AppError(
      `Business registration already exists with status: ${existingForUser.rows[0].approval_status}`,
      409
    );
  }

  const duplicateCheck = await query(
    `SELECT id FROM business_profiles
     WHERE LOWER(registration_number) = LOWER($1)
        OR LOWER(pan_number) = LOWER($2)
     LIMIT 1`,
    [payload.registrationNumber, payload.panNumber]
  );

  if (duplicateCheck.rowCount > 0) {
    throw new AppError(
      'A business with this registration number or PAN number is already registered',
      409
    );
  }

  const res = await query(
    `INSERT INTO business_profiles (
       user_id, business_name, registration_number, pan_number,
       business_address, contact_name, phone, email, approval_status
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'pending')
     RETURNING *`,
    [
      userId,
      payload.businessName,
      payload.registrationNumber,
      payload.panNumber,
      payload.businessAddress,
      payload.contactName,
      payload.phone,
      payload.email.toLowerCase(),
    ]
  );

  return formatBusinessProfile(res.rows[0]);
};

export const getBusinessProfile = async (userId) => {
  const res = await query('SELECT * FROM business_profiles WHERE user_id = $1 LIMIT 1', [userId]);

  if (res.rowCount === 0) {
    throw new AppError('Business profile not found', 404);
  }

  return formatBusinessProfile(res.rows[0]);
};

export const getBusinessStatus = async (userId) => {
  const res = await query(
    `SELECT id, business_name, approval_status, rejection_reason, reviewed_at, created_at
     FROM business_profiles
     WHERE user_id = $1
     LIMIT 1`,
    [userId]
  );

  if (res.rowCount === 0) {
    return {
      hasRegistered: false,
      approvalStatus: null,
    };
  }

  const row = res.rows[0];
  return {
    hasRegistered: true,
    id: row.id,
    businessName: row.business_name,
    approvalStatus: row.approval_status,
    rejectionReason: row.rejection_reason,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
  };
};
