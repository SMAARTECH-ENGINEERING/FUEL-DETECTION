const VEHICLE_STATUSES = Object.freeze({
  ACTIVE: 'active',
  MAINTENANCE: 'maintenance',
  INACTIVE: 'inactive',
  RETIRED: 'retired',
});

const VEHICLE_STATUS_VALUES = Object.values(VEHICLE_STATUSES);

// Statuses settable via the generic update endpoint — 'retired' is exclusively
// reached via DELETE (and reversed via reactivate) so it's never ambiguous
// which code path took a vehicle out of the fleet.
const OPERATIONAL_STATUS_VALUES = [
  VEHICLE_STATUSES.ACTIVE,
  VEHICLE_STATUSES.MAINTENANCE,
  VEHICLE_STATUSES.INACTIVE,
];

module.exports = { VEHICLE_STATUSES, VEHICLE_STATUS_VALUES, OPERATIONAL_STATUS_VALUES };
