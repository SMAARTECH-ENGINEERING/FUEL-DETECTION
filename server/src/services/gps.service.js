const telemetryRepository = require("../repositories/telemetry.repository");
const ApiError = require("../utils/ApiError");
const { ROLES } = require("../constants/roles");
const { assertVehicleAccess } = require("./vehicleAccessGuard");

const HAS_LOCATION_FILTER = { location: { $ne: null } };

const shapeForMap = (doc) => ({
  vehicle: doc.vehicle,
  location: doc.location,
  speed: doc.speed,
  heading: doc.heading,
  timestamp: doc.timestamp,
});

const getCurrentLocation = async (vehicleId, requester) => {
  await assertVehicleAccess(vehicleId, requester);

  const reading = await telemetryRepository.findLatestForVehicle(
    vehicleId,
    HAS_LOCATION_FILTER,
  );
  if (!reading)
    throw ApiError.notFound("No GPS location found for this vehicle");

  return shapeForMap(reading);
};

const getHistory = async (vehicleId, queryString, requester) => {
  await assertVehicleAccess(vehicleId, requester);

  const { data, meta } = await telemetryRepository.list(
    { ...queryString, vehicle: vehicleId },
    HAS_LOCATION_FILTER,
  );

  return { data: data.map(shapeForMap), meta };
};

const getFleetLocations = async (requester) => {
  const baseFilter =
    requester.role === ROLES.SUPER_ADMIN
      ? HAS_LOCATION_FILTER
      : { ...HAS_LOCATION_FILTER, company: requester.company };

  const readings = await telemetryRepository.findLatestPerVehicle(baseFilter);
  return readings.map(shapeForMap);
};

module.exports = { getCurrentLocation, getHistory, getFleetLocations };
