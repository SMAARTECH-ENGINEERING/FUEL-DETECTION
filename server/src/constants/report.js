const REPORT_FORMATS = Object.freeze({
  JSON: 'json',
  CSV: 'csv',
});

const REPORT_FORMAT_VALUES = Object.values(REPORT_FORMATS);

// A report with no explicit from/to defaults to this trailing window —
// bounded so a careless caller can't trigger an unbounded collection scan.
const DEFAULT_REPORT_RANGE_DAYS = 30;

module.exports = { REPORT_FORMATS, REPORT_FORMAT_VALUES, DEFAULT_REPORT_RANGE_DAYS };
