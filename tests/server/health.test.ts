import express from 'express';
import request from 'supertest';
import { vi, describe, it, expect } from 'vitest';

vi.mock('../../server/context.js', async () => {
  const actual = await vi.importActual('../../server/context.js');
  return {
    ...actual,
    query: vi.fn().mockImplementation(async (sql: string) => {
      if (String(sql).trim().startsWith('SELECT 1')) {
        return [{}];
      }
      if (String(sql).includes('information_schema.tables')) {
        return [
          { TABLE_NAME: 'users' },
          { TABLE_NAME: 'user_sessions' },
          { TABLE_NAME: 'clinics' },
          { TABLE_NAME: 'clinic_subscriptions' },
        ];
      }
      return [];
    }),
    isEmailConfigured: vi.fn().mockReturnValue(true),
  };
});

import { registerHealthRoutes } from '../../server/routes/health.routes.js';

describe('Health routes', () => {
  it('returns ok when database tables exist', async () => {
    const app = express();
    app.use(express.json());
    registerHealthRoutes(app);

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.mysql).toBe(true);
    expect(response.body.data.email.configured).toBe(true);
    expect(response.body.data.missingTables).toEqual([]);
  });
});
