const express = require('express');
const request = require('supertest');
const mongoose = require('mongoose');
const { restrictTo, requirePermission, attachCompanyScope } = require('../src/middleware/rbac');
const { errorHandler } = require('../src/middleware/errorHandler');
const { ROLES } = require('../src/constants/roles');

const buildApp = (middleware, user) => {
  const app = express();
  app.use((req, res, next) => {
    req.user = user;
    next();
  });
  app.get('/protected', middleware, (req, res) => res.status(200).json({ success: true, scope: req.scope }));
  app.use(errorHandler);
  return app;
};

describe('RBAC middleware (unit)', () => {
  describe('restrictTo', () => {
    it('allows a role in the allow-list', async () => {
      const app = buildApp(restrictTo(ROLES.COMPANY_ADMIN), { role: ROLES.COMPANY_ADMIN });
      const res = await request(app).get('/protected');
      expect(res.status).toBe(200);
    });

    it('rejects a role not in the allow-list', async () => {
      const app = buildApp(restrictTo(ROLES.COMPANY_ADMIN), { role: ROLES.DRIVER });
      const res = await request(app).get('/protected');
      expect(res.status).toBe(403);
    });
  });

  describe('requirePermission', () => {
    it('allows super_admin via wildcard', async () => {
      const app = buildApp(requirePermission('vehicle:delete'), { role: ROLES.SUPER_ADMIN });
      const res = await request(app).get('/protected');
      expect(res.status).toBe(200);
    });

    it('allows company_admin via the resource manage wildcard', async () => {
      const app = buildApp(requirePermission('vehicle:delete'), { role: ROLES.COMPANY_ADMIN });
      const res = await request(app).get('/protected');
      expect(res.status).toBe(200);
    });

    it('rejects viewer for a write permission', async () => {
      const app = buildApp(requirePermission('vehicle:delete'), { role: ROLES.VIEWER });
      const res = await request(app).get('/protected');
      expect(res.status).toBe(403);
    });

    it('allows viewer for an explicitly granted read permission', async () => {
      const app = buildApp(requirePermission('dashboard:read'), { role: ROLES.VIEWER });
      const res = await request(app).get('/protected');
      expect(res.status).toBe(200);
    });
  });

  describe('attachCompanyScope', () => {
    it('sets companyId to null for super_admin', async () => {
      const app = buildApp(attachCompanyScope, { role: ROLES.SUPER_ADMIN, company: 'someCompanyId' });
      const res = await request(app).get('/protected');
      expect(res.body.scope.companyId).toBeNull();
    });

    it('scopes to the caller company for non-super_admin roles', async () => {
      const companyId = new mongoose.Types.ObjectId().toString();
      const app = buildApp(attachCompanyScope, { role: ROLES.COMPANY_ADMIN, company: companyId });
      const res = await request(app).get('/protected');
      expect(res.body.scope.companyId).toBe(companyId);
    });
  });
});
