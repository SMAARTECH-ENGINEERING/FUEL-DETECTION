const path = require('path');
const driverRepository = require('../repositories/driver.repository');
const userRepository = require('../repositories/user.repository');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const { DRIVER_STATUSES } = require('../constants/driverStatus');

const ADMIN_EDITABLE_FIELDS = [
  'licenseNumber',
  'licenseClass',
  'licenseExpiry',
  'dateOfBirth',
  'address',
  'emergencyContact',
  'status',
];

const assertManageable = (driver, requester) => {
  if (!hasPermission(requester.role, 'driver:manage')) {
    throw ApiError.forbidden('You do not have permission to manage this driver');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && driver.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this driver');
  }
};

const create = async (payload, requester) => {
  const targetUser = await userRepository.findById(payload.userId);
  if (!targetUser) throw ApiError.notFound('User not found');
  if (targetUser.role !== ROLES.DRIVER) {
    throw ApiError.badRequest('The referenced user must have the driver role');
  }

  if (requester.role !== ROLES.SUPER_ADMIN) {
    if (!targetUser.company || targetUser.company.toString() !== requester.company.toString()) {
      throw ApiError.forbidden('You do not have access to this user');
    }
  }

  const alreadyHasProfile = await driverRepository.existsByUser(payload.userId);
  if (alreadyHasProfile) {
    throw ApiError.conflict('This user already has a driver profile');
  }

  return driverRepository.create({
    user: payload.userId,
    company: targetUser.company,
    licenseNumber: payload.licenseNumber,
    licenseClass: payload.licenseClass,
    licenseExpiry: payload.licenseExpiry,
    dateOfBirth: payload.dateOfBirth,
    address: payload.address,
    emergencyContact: payload.emergencyContact,
  });
};

const list = (queryString, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return driverRepository.list(queryString, baseFilter);
};

const getById = async (id, requester) => {
  const driver = await driverRepository.findById(id);
  if (!driver) throw ApiError.notFound('Driver not found');

  if (driver.user._id.toString() === requester.id) return driver;

  if (!hasPermission(requester.role, 'driver:read')) {
    throw ApiError.forbidden('You do not have permission to view this driver');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && driver.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this driver');
  }
  return driver;
};

const update = async (id, payload, requester) => {
  const driver = await driverRepository.findById(id);
  if (!driver) throw ApiError.notFound('Driver not found');
  assertManageable(driver, requester);

  const updatePayload = {};
  ADMIN_EDITABLE_FIELDS.forEach((field) => {
    if (payload[field] !== undefined) updatePayload[field] = payload[field];
  });

  if (Object.keys(updatePayload).length === 0) {
    throw ApiError.badRequest('No valid fields to update');
  }

  return driverRepository.updateById(id, updatePayload);
};

const terminate = async (id, requester) => {
  const driver = await driverRepository.findById(id);
  if (!driver) throw ApiError.notFound('Driver not found');
  assertManageable(driver, requester);

  if (driver.status === DRIVER_STATUSES.TERMINATED) {
    throw ApiError.badRequest('Driver is already terminated');
  }
  return driverRepository.updateById(id, { status: DRIVER_STATUSES.TERMINATED });
};

const reactivate = async (id, requester) => {
  const driver = await driverRepository.findById(id);
  if (!driver) throw ApiError.notFound('Driver not found');
  assertManageable(driver, requester);

  if (driver.status === DRIVER_STATUSES.ACTIVE) {
    throw ApiError.badRequest('Driver is already active');
  }
  return driverRepository.updateById(id, { status: DRIVER_STATUSES.ACTIVE });
};

const uploadPhoto = async (id, file, requester) => {
  if (!file) throw ApiError.badRequest('No file uploaded');

  const driver = await driverRepository.findById(id);
  if (!driver) throw ApiError.notFound('Driver not found');
  assertManageable(driver, requester);

  const relativePath = path.relative(process.cwd(), file.path).split(path.sep).join('/');
  return driverRepository.updateById(id, { photoUrl: `/${relativePath}` });
};

module.exports = { create, list, getById, update, terminate, reactivate, uploadPhoto };
