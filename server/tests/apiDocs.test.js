const request = require('supertest');
const app = require('../src/app');
const swaggerSpec = require('../src/docs/swagger');
const env = require('../src/config/env');

/**
 * There's no business logic in this module to unit-test — it's a
 * documentation consolidation pass. What's worth an automated check is that
 * the spec itself doesn't silently break: swagger-jsdoc parses comment
 * blocks by regex, so a malformed @swagger annotation in any of the 24
 * route files fails quietly (fewer paths, not a thrown error) rather than
 * loudly, and a broken $ref would be invisible until a real client choked
 * on the JSON.
 */
describe('API Documentation', () => {
  it('builds a spec with every declared tag and no orphaned references', () => {
    expect(swaggerSpec.openapi).toBe('3.0.0');
    expect(swaggerSpec.tags.length).toBeGreaterThanOrEqual(23);

    const declaredTagNames = new Set(swaggerSpec.tags.map((t) => t.name));
    const usedTagNames = new Set();
    Object.values(swaggerSpec.paths).forEach((pathItem) => {
      Object.values(pathItem).forEach((operation) => {
        (operation.tags || []).forEach((tag) => usedTagNames.add(tag));
      });
    });

    usedTagNames.forEach((tag) => {
      expect(declaredTagNames.has(tag)).toBe(true);
    });
  });

  it('documents a substantial number of paths (one per route file, at minimum)', () => {
    expect(Object.keys(swaggerSpec.paths).length).toBeGreaterThanOrEqual(80);
  });

  it('defines the shared response envelope schemas', () => {
    expect(swaggerSpec.components.schemas.ApiSuccessResponse).toBeDefined();
    expect(swaggerSpec.components.schemas.ApiErrorResponse).toBeDefined();
    expect(swaggerSpec.components.schemas.PaginationMeta).toBeDefined();
  });

  it('serves the Swagger UI and the raw JSON spec', async () => {
    const uiRes = await request(app).get('/api-docs/');
    expect(uiRes.status).toBe(200);
    expect(uiRes.headers['content-type']).toContain('text/html');

    const jsonRes = await request(app).get('/api-docs.json');
    expect(jsonRes.status).toBe(200);
    expect(jsonRes.body.info.title).toBe(env.appName);
    expect(jsonRes.body.paths).toBeDefined();
  });
});
