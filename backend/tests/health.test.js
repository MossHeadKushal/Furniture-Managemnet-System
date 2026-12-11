import { jest } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { closePool, pool } from '../src/database/pool.js';

describe('API v1 Foundation', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await closePool();
  });

  describe('GET /api/v1/health', () => {
    it('returns 200 when PostgreSQL is connected', async () => {
      jest.spyOn(pool, 'query').mockResolvedValueOnce({ rows: [{ ok: 1 }] });

      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ok');
      expect(res.body.data.currency).toBe('NPR');
      expect(res.body.data.database.status).toBe('connected');
    });

    it('returns 503 when PostgreSQL is unavailable', async () => {
      jest.spyOn(pool, 'query').mockRejectedValueOnce(new Error('Connection refused'));

      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(503);
      expect(res.body.success).toBe(false);
      expect(res.body.data.status).toBe('degraded');
      expect(res.body.data.database.status).toBe('disconnected');
    });
  });

  describe('Not Found Handler', () => {
    it('returns 404 JSON for unknown routes', async () => {
      const res = await request(app).get('/api/v1/non-existent-route');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Route not found');
    });
  });
});
