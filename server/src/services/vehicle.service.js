const path = require('path');
const vehicleRepository = require('../repositories/vehicle.repository');
const driverRepository = require('../repositories/driver.repository');
const subscriptionService = require('./subscription.service');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');
const { hasPermission } = require('../constants/rolePermissions');
const { VEHICLE_STATUSES } = require('../constants/vehicleStatus');

const ADMIN_EDITABLE_FIELDS = [
  'registrationNumber',
  'vin',
  'make',
  'model',
  'year',
  'color',
  'fuelType',
  'fuelTankCapacity',
  'odometerReading',
  'status',
  'purchaseDate',
  'insuranceExpiry',
  'registrationExpiry',
];

const resolveCompanyId = (payload, requester) => {
  if (requester.role === ROLES.SUPER_ADMIN) {
    if (!payload.company) {
      throw ApiError.badRequest('company is required when creating a vehicle as super_admin');
    }
    return payload.company;
  }
  if (!requester.company) {
    throw ApiError.badRequest('You must create your company before adding vehicles');
  }
  return requester.company;
};

const assertManageable = (vehicle, requester) => {
  if (!hasPermission(requester.role, 'vehicle:manage')) {
    throw ApiError.forbidden('You do not have permission to manage this vehicle');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && vehicle.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this vehicle');
  }
};

const assertViewable = (vehicle, requester) => {
  if (!hasPermission(requester.role, 'vehicle:read')) {
    throw ApiError.forbidden('You do not have permission to view this vehicle');
  }
  if (requester.role !== ROLES.SUPER_ADMIN && vehicle.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this vehicle');
  }
};

const create = async (payload, requester) => {
  const companyId = resolveCompanyId(payload, requester);
  await subscriptionService.assertCanCreateResource(companyId, 'vehicle');

  return vehicleRepository.create({
    company: companyId,
    registrationNumber: payload.registrationNumber,
    vin: payload.vin || null,
    make: payload.make,
    model: payload.model,
    year: payload.year,
    color: payload.color,
    fuelType: payload.fuelType,
    fuelTankCapacity: payload.fuelTankCapacity,
    odometerReading: payload.odometerReading,
    purchaseDate: payload.purchaseDate,
    insuranceExpiry: payload.insuranceExpiry,
    registrationExpiry: payload.registrationExpiry,
  });
};

const list = (queryString, requester) => {
  const baseFilter = requester.role === ROLES.SUPER_ADMIN ? {} : { company: requester.company };
  return vehicleRepository.list(queryString, baseFilter);
};

const getById = async (id, requester) => {
  const vehicle = await vehicleRepository.findById(id);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  assertViewable(vehicle, requester);
  return vehicle;
};

const update = async (id, payload, requester) => {
  const vehicle = await vehicleRepository.findById(id);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  assertManageable(vehicle, requester);

  const updatePayload = {};
  ADMIN_EDITABLE_FIELDS.forEach((field) => {
    if (payload[field] !== undefined) updatePayload[field] = payload[field];
  });

  if (Object.keys(updatePayload).length === 0) {
    throw ApiError.badRequest('No valid fields to update');
  }

  return vehicleRepository.updateById(id, updatePayload);
};

const retire = async (id, requester) => {
  const vehicle = await vehicleRepository.findById(id);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  assertManageable(vehicle, requester);

  if (vehicle.status === VEHICLE_STATUSES.RETIRED) {
    throw ApiError.badRequest('Vehicle is already retired');
  }
  return vehicleRepository.updateById(id, { status: VEHICLE_STATUSES.RETIRED });
};

const reactivate = async (id, requester) => {
  const vehicle = await vehicleRepository.findById(id);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  assertManageable(vehicle, requester);

  if (vehicle.status !== VEHICLE_STATUSES.RETIRED) {
    throw ApiError.badRequest('Vehicle is not retired');
  }
  return vehicleRepository.updateById(id, { status: VEHICLE_STATUSES.ACTIVE });
};

const assignDriver = async (id, driverId, requester) => {
  const vehicle = await vehicleRepository.findById(id);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  assertManageable(vehicle, requester);

  if (vehicle.assignedDriver) {
    throw ApiError.conflict('This vehicle already has a driver assigned. Unassign first.');
  }

  const driver = await driverRepository.findById(driverId);
  if (!driver) throw ApiError.notFound('Driver not found');
  if (driver.company.toString() !== vehicle.company.toString()) {
    throw ApiError.forbidden('This driver does not belong to the same company as the vehicle');
  }
  if (driver.assignedVehicle) {
    throw ApiError.conflict('This driver is already assigned to another vehicle');
  }

  await driverRepository.updateById(driverId, { assignedVehicle: vehicle._id });
  return vehicleRepository.updateById(id, { assignedDriver: driverId });
};

const unassignDriver = async (id, requester) => {
  const vehicle = await vehicleRepository.findById(id);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  assertManageable(vehicle, requester);

  if (!vehicle.assignedDriver) {
    throw ApiError.badRequest('This vehicle has no driver assigned');
  }

  await driverRepository.updateById(vehicle.assignedDriver, { assignedVehicle: null });
  return vehicleRepository.updateById(id, { assignedDriver: null });
};

const uploadPhoto = async (id, file, requester) => {
  if (!file) throw ApiError.badRequest('No file uploaded');

  const vehicle = await vehicleRepository.findById(id);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  assertManageable(vehicle, requester);

  const relativePath = path.relative(process.cwd(), file.path).split(path.sep).join('/');
  return vehicleRepository.updateById(id, { photoUrl: `/${relativePath}` });
};

module.exports = {
  create,
  list,
  getById,
  update,
  retire,
  reactivate,
  assignDriver,
  unassignDriver,
  uploadPhoto,
};
