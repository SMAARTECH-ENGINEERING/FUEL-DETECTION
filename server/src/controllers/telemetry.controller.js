const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const telemetryService = require('../services/telemetry.service');

const ingest = catchAsync(async (req, res) => {
  const result = await telemetryService.ingest(req.body, req.device);
  return ApiResponse.created(res, {
    message: `Ingested ${result.count} telemetry reading(s)`,
    data: { count: result.count },
  });
});

const list = catchAsync(async (req, res) => {
  const { data, meta } = await telemetryService.list(req.query, req.user);
  return ApiResponse.success(res, { message: 'Telemetry fetched successfully', data, meta });
});

const latest = catchAsync(async (req, res) => {
  const data = await telemetryService.latest(req.query.vehicle, req.user);
  return ApiResponse.success(res, { message: 'Latest telemetry fetched successfully', data });
});

module.exports = { ingest, list, latest };
