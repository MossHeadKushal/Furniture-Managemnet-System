import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { closePool, query } from '../src/database/pool.js';

const testPrefix = `test_${Date.now()}`;
const customerEmail = `${testPrefix}_cust@example.com`;
const customerPhone = `98${String(Date.now()).slice(-8)}`;
const customerPassword = 'Password123!';

const extractCookies = (setCookieHeaders = []) => {
  const cookies = {};
  for (const header of setCookieHeaders) {
    const [pair] = header.split(';');
    const eqIndex = pair.indexOf('=');
    if (eqIndex > 0) {
      const name = pair.slice(0, eqIndex).trim();
      const value = pair.slice(eqIndex + 1).trim();
      cookies[name] = value;
    }
  }
  return cookies;
};

describe('Phase 2 — Authentication, Authorization & Business Registration', () => {
  let customerAccessToken = '';
  let customerCookies = {};
  let adminAccessToken = '';
  let registeredBusinessId = null;

  beforeAll(async () => {
    // Log in as seeded admin
    const adminRes = await request(app).post('/api/v1/auth/login').send({
      identifier: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    expect(adminRes.status).toBe(200);
    adminAccessToken = adminRes.body.data.accessToken;
  });

  afterAll(async () => {
    // Clean up test records created during this suite
    await query('DELETE FROM users WHERE email = $1 OR phone = $2', [customerEmail, customerPhone]);
    await closePool();
  });

  it('1. registers a new customer with valid data and sets HttpOnly refresh + CSRF cookies', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Sita Sharma',
      email: customerEmail,
      phone: customerPhone,
      password: customerPassword,
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe(customerEmail);
    expect(res.body.data.user.role).toBe('customer');
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.refreshToken).toBeUndefined();

    const setCookie = res.headers['set-cookie'] || [];
    expect(setCookie.some((c) => c.startsWith('refresh_token=') && c.includes('HttpOnly'))).toBe(
      true
    );
    customerCookies = extractCookies(setCookie);
    expect(customerCookies.refresh_token).toBeTruthy();
    expect(customerCookies.csrf_token).toBeTruthy();
    customerAccessToken = res.body.data.accessToken;
  });

  it('2. rejects duplicate email or phone registration with 409', async () => {
    const dupEmailRes = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Duplicate Email',
      email: customerEmail,
      password: customerPassword,
    });
    expect(dupEmailRes.status).toBe(409);

    const dupPhoneRes = await request(app).post('/api/v1/auth/register').send({
      fullName: 'Duplicate Phone',
      phone: customerPhone,
      password: customerPassword,
    });
    expect(dupPhoneRes.status).toBe(409);
  });

  it('3. logs in successfully using email or phone', async () => {
    const emailLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: customerEmail,
      password: customerPassword,
    });
    expect(emailLogin.status).toBe(200);
    expect(emailLogin.body.data.accessToken).toBeTruthy();

    const phoneLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: customerPhone,
      password: customerPassword,
    });
    expect(phoneLogin.status).toBe(200);
    expect(phoneLogin.body.data.user.phone).toBe(customerPhone);

    customerAccessToken = phoneLogin.body.data.accessToken;
    customerCookies = extractCookies(phoneLogin.headers['set-cookie']);
  });

  it('4. rejects incorrect password with 401', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      identifier: customerEmail,
      password: 'WrongPassword999!',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('5. rejects expired access token with 401', async () => {
    const expiredToken = jwt.sign({ sub: '1', role: 'customer' }, env.jwt.accessSecret, {
      expiresIn: '-10s',
    });

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.message).toContain('expired');
  });

  it('6. rejects invalid refresh token or missing CSRF token', async () => {
    // Missing CSRF header
    const noCsrfRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`refresh_token=${customerCookies.refresh_token}`]);
    expect(noCsrfRes.status).toBe(403);

    // Invalid refresh token with valid CSRF
    const invalidRefreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [
        'refresh_token=invalid.jwt.token',
        `csrf_token=${customerCookies.csrf_token}`,
      ])
      .set('X-CSRF-Token', customerCookies.csrf_token);
    expect(invalidRefreshRes.status).toBe(401);
  });

  it('7. rotates refresh token and revokes the old refresh token', async () => {
    const oldRefreshToken = customerCookies.refresh_token;
    const oldCsrfToken = customerCookies.csrf_token;

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`refresh_token=${oldRefreshToken}`, `csrf_token=${oldCsrfToken}`])
      .set('X-CSRF-Token', oldCsrfToken);

    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();

    const newCookies = extractCookies(refreshRes.headers['set-cookie']);
    expect(newCookies.refresh_token).toBeTruthy();
    expect(newCookies.refresh_token).not.toBe(oldRefreshToken);

    // Reusing the rotated-out old refresh token must fail
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [`refresh_token=${oldRefreshToken}`, `csrf_token=${newCookies.csrf_token}`])
      .set('X-CSRF-Token', newCookies.csrf_token);
    expect(reuseRes.status).toBe(401);

    // Re-login to get a fresh active session for subsequent tests
    const relogin = await request(app).post('/api/v1/auth/login').send({
      identifier: customerEmail,
      password: customerPassword,
    });
    customerAccessToken = relogin.body.data.accessToken;
    customerCookies = extractCookies(relogin.headers['set-cookie']);
  });

  it('8. logs out and revokes the refresh token', async () => {
    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Cookie', [
        `refresh_token=${customerCookies.refresh_token}`,
        `csrf_token=${customerCookies.csrf_token}`,
      ])
      .set('X-CSRF-Token', customerCookies.csrf_token);

    expect(logoutRes.status).toBe(200);

    // Refreshing with the logged-out token must fail
    const postLogoutRefresh = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Cookie', [
        `refresh_token=${customerCookies.refresh_token}`,
        `csrf_token=${customerCookies.csrf_token}`,
      ])
      .set('X-CSRF-Token', customerCookies.csrf_token);
    expect(postLogoutRefresh.status).toBe(401);

    // Re-login for remaining tests
    const relogin = await request(app).post('/api/v1/auth/login').send({
      identifier: customerEmail,
      password: customerPassword,
    });
    customerAccessToken = relogin.body.data.accessToken;
    customerCookies = extractCookies(relogin.headers['set-cookie']);
  });

  it('9. prevents customer from accessing admin endpoints (403 Forbidden)', async () => {
    const res = await request(app)
      .get('/api/v1/admin/businesses')
      .set('Authorization', `Bearer ${customerAccessToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('10. supports business registration (pending) and admin approval flow', async () => {
    const regRes = await request(app)
      .post('/api/v1/business/register')
      .set('Authorization', `Bearer ${customerAccessToken}`)
      .send({
        businessName: `Himalayan Timber Co ${testPrefix}`,
        registrationNumber: `REG-${testPrefix}`,
        panNumber: `PAN-${testPrefix}`,
        businessAddress: 'Patan Industrial Estate, Lalitpur',
        contactName: 'Sita Sharma',
        phone: customerPhone,
        email: customerEmail,
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.business.approvalStatus).toBe('pending');
    registeredBusinessId = regRes.body.data.business.id;

    // Customer checks status
    const statusBefore = await request(app)
      .get('/api/v1/business/status')
      .set('Authorization', `Bearer ${customerAccessToken}`);
    expect(statusBefore.status).toBe(200);
    expect(statusBefore.body.data.approvalStatus).toBe('pending');

    // Admin approves the business
    const approveRes = await request(app)
      .patch(`/api/v1/admin/business/${registeredBusinessId}/approval`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ status: 'approved' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.business.approvalStatus).toBe('approved');

    // Customer's /auth/me now reflects role 'business' and businessStatus 'approved'
    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${customerAccessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.role).toBe('business');
    expect(meRes.body.data.user.businessStatus).toBe('approved');
  });
});
