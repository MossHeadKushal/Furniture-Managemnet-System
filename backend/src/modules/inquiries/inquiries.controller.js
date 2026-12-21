import { query } from '../../database/pool.js';
import { AppError } from '../../utils/AppError.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/response.js';

const formatInquiry = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  phone: row.phone,
  subject: row.subject,
  message: row.message,
  status: row.status,
  adminNotes: row.admin_notes,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export const createInquiry = asyncHandler(async (req, res) => {
  const { name, email, phone, subject, message } = req.body;

  const result = await query(
    `INSERT INTO inquiries (name, email, phone, subject, message)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [name, email.toLowerCase(), phone, subject, message]
  );

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Your inquiry has been submitted. Our design team will respond within 24 hours.',
    data: { inquiry: formatInquiry(result.rows[0]) },
  });
});

export const adminListInquiries = asyncHandler(async (req, res) => {
  const statusFilter = req.query.status;
  const params = [];
  let whereClause = '';

  if (statusFilter && ['new', 'reviewed', 'resolved'].includes(statusFilter)) {
    params.push(statusFilter);
    whereClause = 'WHERE status = $1';
  }

  const result = await query(
    `SELECT * FROM inquiries ${whereClause} ORDER BY created_at DESC LIMIT 100`,
    params
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Inquiries fetched successfully',
    data: { inquiries: result.rows.map(formatInquiry) },
  });
});

export const adminUpdateInquiry = asyncHandler(async (req, res) => {
  const inquiryId = Number.parseInt(req.params.id, 10);
  if (Number.isNaN(inquiryId)) {
    throw new AppError('Invalid inquiry ID', 400);
  }

  const { status, adminNotes } = req.body;
  const result = await query(
    `UPDATE inquiries
     SET status = $1,
         admin_notes = COALESCE($2, admin_notes),
         updated_at = NOW()
     WHERE id = $3
     RETURNING *`,
    [status, adminNotes ?? null, inquiryId]
  );

  if (result.rowCount === 0) {
    throw new AppError('Inquiry not found', 404);
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Inquiry updated',
    data: { inquiry: formatInquiry(result.rows[0]) },
  });
});
