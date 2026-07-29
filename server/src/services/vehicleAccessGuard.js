const vehicleRepository = require('../repositories/vehicle.repository');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../constants/roles');

/**
 * Shared by any module that exposes a per-vehicle view (GPS, Fuel
 * Monitoring, ...): confirms the vehicle exists and, unless the requester
 * is super_admin, belongs to their own company. Extracted once a third
 * concrete module needed the identical check.
 */
const assertVehicleAccess = async (vehicleId, requester) => {
  const vehicle = await vehicleRepository.findById(vehicleId);
  if (!vehicle) throw ApiError.notFound('Vehicle not found');
  if (requester.role !== ROLES.SUPER_ADMIN && vehicle.company.toString() !== requester.company.toString()) {
    throw ApiError.forbidden('You do not have access to this vehicle');
  }
  return vehicle;
};

module.exports = { assertVehicleAccess };
