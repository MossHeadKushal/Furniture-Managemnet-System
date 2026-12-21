import request from 'supertest';
import app from '../src/app.js';
import { closePool, query } from '../src/database/pool.js';

describe('Inquiries & Password Reset API', () => {
  let createdInquiryId = null;

  afterAll(async () => {
    if (createdInquiryId) {
      await query('DELETE FROM inquiries WHERE id = $1', [createdInquiryId]);
    }
    await closePool();
  });

  it('creates a customer inquiry via POST /api/v1/inquiries', async () => {
    const res = await request(app).post('/api/v1/inquiries').send({
      name: 'Aarav Shrestha',
      email: 'aarav.inquiry@example.com',
      phone: '+977 9800001122',
      subject: 'Custom Furniture',
      message: 'Looking for a custom sheesham dining table for 8 people.',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.inquiry.name).toBe('Aarav Shrestha');
    expect(res.body.data.inquiry.status).toBe('new');
    createdInquiryId = res.body.data.inquiry.id;
  });

  it('rejects unauthenticated access to GET /api/v1/inquiries/admin', async () => {
    const res = await request(app).get('/api/v1/inquiries/admin');
    expect(res.status).toBe(401);
  });

  it('accepts POST /api/v1/auth/forgot-password safely without leaking account existence', async () => {
    const res = await request(app).post('/api/v1/auth/forgot-password').send({
      identifier: 'nonexistent-user@example.com',
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
