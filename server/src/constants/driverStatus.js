const DRIVER_STATUSES = Object.freeze({
  ACTIVE: 'active',
  ON_LEAVE: 'on_leave',
  SUSPENDED: 'suspended',
  TERMINATED: 'terminated',
});

const DRIVER_STATUS_VALUES = Object.values(DRIVER_STATUSES);

module.exports = { DRIVER_STATUSES, DRIVER_STATUS_VALUES };
