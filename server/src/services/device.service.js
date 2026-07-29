const crypto = require('crypto');
const deviceRepository = require('../repositories/device.repository');
const vehicleRepository = require('../repositories/vehicle.repository');
const tokenService = require('./token.service');
const subscriptionService = require('./subscription.service');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const { DEVICE_STATUSES } = require('../constants/deviceStatus');

const ADMIN_EDITABLE_FIELDS = [
  'serialNumber',
  'imei',
  'simNumber',
  'manufacturer',
  'model',
  'firmwareVersion',
  'status',
];

const resolveCompanyId = (payload, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!payload.company) {
      throw ApiError.badRequest('company is required when creating a device as super_admin');
    }
    return payload.company;
  }
  if (!requester.company) {
    throw ApiError.badRequest('You must create your company before adding devices');
  }
  return requester.company;
};

const assertManageable = (device, requester) => {
  if (!hasPermission(requester.role, 'device:manage')) {
    throw ApiError.forbidden('You do not have permission to manage this device');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && device.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this device');
  }
};

const assertViewable = (device, requester) => {
  if (!hasPermission(requester.role, 'device:read')) {
    throw ApiError.forbidden('You do not have permission to view this device');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && device.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this device');
  }
};

const create = async (payload, requester) => {
  const companyId = resolveCompanyId(payload, requester);
  await subscriptionService.assertCanCreateResource(companyId, 'device');

  return deviceRepository.create({
    company: companyId,
    deviceType: payload.deviceType,
    serialNumber: payload.serialNumber,
    imei: payload.imei || null,
    simNumber: payload.simNumber || null,
    manufacturer: payload.manufacturer || null,
    model: payload.model || null,
    firmwareVersion: payload.firmwareVersion || null,
  });
};

const list = (queryString, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return deviceRepository.list(queryString, baseFilter);
};

const getById = async (id, requester) => {
  const device = await deviceRepository.findById(id);
  if (!device) throw ApiError.notFound('Device not found');
  assertViewable(device, requester);
  return device;
};

const update = async (id, payload, requester) => {
  const device = await deviceRepository.findById(id);
  if (!device) throw ApiError.notFound('Device not found');
  assertManageable(device, requester);

  const updatePayload = {};
  ADMIN_EDITABLE_FIELDS.forEach((field) => {
    if (payload[field] !== undefined) updatePayload[field] = payload[field];
  });

  if (Object.keys(updatePayload).length === 0) {
    throw ApiError.badRequest('No valid fields to update');
  }

  return deviceRepository.updateById(id, updatePayload);
};

const decommission = async (id, requester) => {
  const device = await deviceRepository.findById(id);
  if (!device) throw ApiError.notFound('Device not found');
  assertManageable(device, requester);

  if (device.status === DEVICE_STATUSES.DECOMMISSIONED) {
    throw ApiError.badRequest('Device is already decommissioned');
  }
  return deviceRepository.updateById(id, { status: DEVICE_STATUSES.DECOMMISSIONED });
};

const reactivate = async (id, requester) => {
  const device = await deviceRepository.findById(id);
  if (!device) throw ApiError.notFound('Device not found');
  assertManageable(device, requester);

  if (device.status !== DEVICE_STATUSES.DECOMMISSIONED) {
    throw ApiError.badRequest('Device is not decommissioned');
  }
  return deviceRepository.updateById(id, { status: DEVICE_STATUSES.ACTIVE });
};

const install = async (id, vehicleId, requester) => {
  const device = await deviceRepository.findById(id);
  if (!device) throw ApiError.notFound('Device not found');
  assertManageable(device, requester);

  if (device.vehicle) {
    throw ApiError.conflict('This device is already installed in a vehicle. Uninstall it first.');
  }

  const vehicle = await vehicleRepository.findById(vehicleId);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  if (vehicle.company.toString() !== device.company.toString()) {
    throw ApiError.forbidden('This vehicle does not belong to the same company as the device');
  }

  return deviceRepository.updateById(id, { vehicle: vehicleId, installedAt: new Date() });
};

const uninstall = async (id, requester) => {
  const device = await deviceRepository.findById(id);
  if (!device) throw ApiError.notFound('Device not found');
  assertManageable(device, requester);

  if (!device.vehicle) {
    throw ApiError.badRequest('This device is not installed in any vehicle');
  }

  return deviceRepository.updateById(id, { vehicle: null, installedAt: null });
};

const generateApiKey = async (id, requester) => {
  const device = await deviceRepository.findById(id);
  if (!device) throw ApiError.notFound('Device not found');
  assertManageable(device, requester);

  const rawKey = crypto.randomBytes(32).toString('hex');
  await deviceRepository.updateById(id, {
    apiKeyHash: tokenService.hashToken(rawKey),
    apiKeyGeneratedAt: new Date(),
  });

  return rawKey;
};

module.exports = {
  create,
  list,
  getById,
  update,
  decommission,
  reactivate,
  install,
  uninstall,
  generateApiKey,
};
