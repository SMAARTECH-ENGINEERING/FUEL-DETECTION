const DEVICE_STATUSES = Object.freeze({
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  MAINTENANCE: 'maintenance',
  FAULTY: 'faulty',
  DECOMMISSIONED: 'decommissioned',
});

const DEVICE_STATUS_VALUES = Object.values(DEVICE_STATUSES);

// Settable via the generic update endpoint — 'decommissioned' is exclusively
// reached via DELETE (and reversed via reactivate), same convention as
// Vehicle's OPERATIONAL_STATUS_VALUES.
const OPERATIONAL_STATUS_VALUES = [
  DEVICE_STATUSES.ACTIVE,
  DEVICE_STATUSES.INACTIVE,
  DEVICE_STATUSES.MAINTENANCE,
  DEVICE_STATUSES.FAULTY,
];

module.exports = { DEVICE_STATUSES, DEVICE_STATUS_VALUES, OPERATIONAL_STATUS_VALUES };
