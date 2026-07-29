const ENGINE_STATUSES = Object.freeze({
  ON: 'on',
  OFF: 'off',
  IDLE: 'idle',
});

const ENGINE_STATUS_VALUES = Object.values(ENGINE_STATUSES);

module.exports = { ENGINE_STATUSES, ENGINE_STATUS_VALUES };
