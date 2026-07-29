const swaggerJSDoc = require('swagger-jsdoc');
const env = require('../config/env');

const API_DESCRIPTION = `
REST API for the Smart Fuel Theft Detection & Fleet Tracking System — a multi-tenant
platform for fleet operators to track vehicles, detect fuel theft, monitor maintenance,
and manage their organization.

## Authentication
Register via \`POST /auth/register\` (creates a \`company_admin\` account with no
company yet), then \`POST /companies\` to create the company, then invite team members
via \`POST /users\`. Every subsequent request authenticates with \`Authorization: Bearer
<accessToken>\`. Access tokens are short-lived (15 minutes); \`POST /auth/refresh\`
exchanges the httpOnly refresh-token cookie for a new one.

## Response envelope
Every endpoint returns the same JSON shape. Success:
\`{ success: true, statusCode, message, data?, meta? }\`. Failure:
\`{ success: false, statusCode, message, errors: [] }\` (see \`ApiSuccessResponse\` /
\`ApiErrorResponse\` under Schemas).

## Pagination, filtering, sorting
List endpoints accept \`page\`/\`limit\` (default 1/20, max 100), \`sort\` (e.g.
\`-createdAt\`), a free-text \`search\` where noted, and arbitrary field filters
including range operators (\`field[gte]\`/\`field[lte]\`/\`field[gt]\`/\`field[lt]\`).
Responses include a \`meta\` object (see \`PaginationMeta\` under Schemas).

## Multi-tenancy
Every resource is scoped to the caller's company automatically; \`super_admin\` accounts
can act across companies and must supply an explicit \`company\` parameter where a route
requires one.

## Real-time features
GPS positions (\`/gps\` namespace) and notifications (\`/notifications\` namespace) are
also available live via Socket.IO, authenticated the same way as REST
(\`socket.handshake.auth.token\`) — not representable in this OpenAPI document, see the
README's per-module sections for connection examples.

## Rate limits
General API traffic is limited per IP; auth endpoints have a tighter limit. Device
telemetry ingestion has its own, more generous limit suited to high-frequency reporting.
`.trim();

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: env.appName,
      version: '1.0.0',
      description: API_DESCRIPTION,
      contact: {
        name: 'Fleet Platform Engineering',
        email: 'engineering@example.com',
      },
      license: {
        name: 'UNLICENSED',
      },
    },
    servers: [
      {
        url: `http://localhost:${env.port}${env.apiPrefix}`,
        description: 'Local development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ApiSuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            statusCode: { type: 'integer', example: 200 },
            message: { type: 'string', example: 'Request completed successfully' },
            data: { type: 'object', nullable: true, description: 'Endpoint-specific payload' },
            meta: { '$ref': '#/components/schemas/PaginationMeta' },
          },
        },
        ApiErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            statusCode: { type: 'integer', example: 400 },
            message: { type: 'string', example: 'Validation failed.' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string', example: 'email' },
                  message: { type: 'string', example: '"email" must be a valid email' },
                },
              },
            },
          },
        },
        PaginationMeta: {
          type: 'object',
          nullable: true,
          description: 'Present on list endpoints only',
          properties: {
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 20 },
            total: { type: 'integer', example: 137 },
            totalPages: { type: 'integer', example: 7 },
          },
        },
      },
    },
    tags: [
      { name: 'Health', description: 'Service health checks' },
      { name: 'Auth', description: 'Authentication, sessions and password management' },
      { name: 'Roles & Permissions', description: 'Role and permission introspection' },
      { name: 'Company Management', description: 'Multi-tenant company (organization) management' },
      { name: 'User Management', description: 'Company staff account management (fleet_manager/driver/viewer)' },
      { name: 'Driver Management', description: 'Driver operational profiles: license, status, photo' },
      { name: 'Vehicle Management', description: 'Fleet vehicle registry, status, and driver assignment' },
      { name: 'IoT Device Management', description: 'GPS/fuel-sensor hardware inventory and vehicle installation' },
      { name: 'Telemetry API', description: 'Device-authenticated ingest of GPS/fuel/engine readings' },
      { name: 'GPS Tracking', description: 'Live and historical vehicle location (REST + Socket.IO /gps namespace)' },
      { name: 'Fuel Monitoring', description: 'Fuel level tracking, refuel/drop event detection, and consumption' },
      { name: 'Fuel Theft Detection', description: 'Theft alert detection from fuel drops correlated with vehicle movement, and triage' },
      { name: 'Trip Management', description: 'Trip start/stop inference from GPS breadcrumbs' },
      { name: 'Alerts', description: 'Unified inbox aggregating alerts from theft detection and future alert sources' },
      { name: 'Notifications', description: 'Per-user email + in-app (Socket.IO /notifications) delivery of alerts' },
      { name: 'Geofence', description: 'Circular/polygon zones with enter/exit crossing detection' },
      { name: 'Maintenance', description: 'Recurring service schedules, due-detection, and completed-service history' },
      { name: 'Reports', description: 'Read-only aggregated reports (fleet summary, trips, fuel, theft, maintenance, alerts), JSON or CSV' },
      { name: 'Dashboard', description: 'Live fleet KPI snapshot, per-day trends, and a per-vehicle status grid' },
      { name: 'AI Prediction', description: 'Explainable statistical forecasts: fuel consumption trend, maintenance due-date projection, theft risk score' },
      { name: 'Settings', description: 'Per-company detection thresholds and timezone, read by Modules 11, 12, and 19' },
      { name: 'Audit Logs', description: 'Read-only, append-only record of who changed what, captured by a global middleware plus explicit auth-event hooks' },
      { name: 'Subscription & Billing', description: 'Per-company plan tier, usage-limit enforcement, and a manually-recorded billing history — no real payment processing' },
    ],
  },
  apis: ['./src/routes/**/*.js'],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
