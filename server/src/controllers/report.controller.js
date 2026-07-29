const catchAsync = require('../utils/catchAsync');
const ApiResponse = require('../utils/ApiResponse');
const reportService = require('../services/report.service');
const { toCsv } = require('../utils/csv');
const { REPORT_FORMATS } = require('../constants/report');

/**
 * Shared by all six endpoints below: format=csv sends the report's tabular
 * rows (csvRows) as a file download; otherwise the full report object goes
 * out through the normal envelope, with csvRows stripped since it's an
 * internal formatting detail, not part of the documented JSON shape.
 */
const sendReport = (res, reportName, message) => (report) => {
  const { csvRows, ...jsonBody } = report;

  if (res.req.query.format === REPORT_FORMATS.CSV) {
    res.set('Content-Type', 'text/csv');
    res.set('Content-Disposition', `attachment; filename="${reportName}.csv"`);
    return res.send(toCsv(csvRows));
  }

  return ApiResponse.success(res, { message, data: jsonBody });
};

const fleetSummary = catchAsync(async (req, res) => {
  const report = await reportService.getFleetSummaryReport(req.query, req.user);
  return sendReport(res, 'fleet-summary', 'Fleet summary report generated successfully')(report);
});

const trips = catchAsync(async (req, res) => {
  const report = await reportService.getTripsReport(req.query, req.user);
  return sendReport(res, 'trips-report', 'Trips report generated successfully')(report);
});

const fuel = catchAsync(async (req, res) => {
  const report = await reportService.getFuelReport(req.query, req.user);
  return sendReport(res, 'fuel-report', 'Fuel report generated successfully')(report);
});

const theft = catchAsync(async (req, res) => {
  const report = await reportService.getTheftReport(req.query, req.user);
  return sendReport(res, 'theft-report', 'Theft report generated successfully')(report);
});

const maintenance = catchAsync(async (req, res) => {
  const report = await reportService.getMaintenanceReport(req.query, req.user);
  return sendReport(res, 'maintenance-report', 'Maintenance report generated successfully')(report);
});

const alerts = catchAsync(async (req, res) => {
  const report = await reportService.getAlertsReport(req.query, req.user);
  return sendReport(res, 'alerts-report', 'Alerts report generated successfully')(report);
});

module.exports = { fleetSummary, trips, fuel, theft, maintenance, alerts };
