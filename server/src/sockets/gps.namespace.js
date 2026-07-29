const jwt = require("jsonwebtoken");
const env = require("../config/env");
const logger = require("../config/logger");
const userRepository = require("../repositories/user.repository");
const eventBus = require("../utils/eventBus");
const { ROLES } = require("../constants/roles");
const { hasPermission } = require("../constants/rolePermissions");

const companyRoom = (companyId) => `company:${companyId}`;

/**
 * Live GPS push. Authenticates the same JWT used everywhere else (handshake
 * auth, not a header — sockets don't have per-request headers), joins the
 * caller's own company room, and forwards whatever telemetry.service emits
 * on the shared eventBus. Telemetry ingestion has no idea this exists.
 */
const registerGpsNamespace = (io) => {
  const gpsNamespace = io.of("/gps");

  gpsNamespace.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token || socket.handshake.query?.token;
      if (!token) {
        next(new Error("Authentication token is required"));
        return;
      }

      const decoded = jwt.verify(token, env.jwt.accessSecret);
      const user = await userRepository.findById(decoded.sub);
      if (!user || !user.isActive) {
        next(new Error("Invalid or inactive user"));
        return;
      }
      if (!hasPermission(user.role, "gps:read")) {
        next(new Error("Insufficient permissions"));
        return;
      }

      socket.user = user;
      next();
    } catch (err) {
      next(new Error("Invalid authentication token"));
    }
  });

  gpsNamespace.on("connection", (socket) => {
    const { user } = socket;

    if (user.role === ROLES.SUPER_ADMIN) {
      const requestedCompany = socket.handshake.query?.company;
      if (requestedCompany) socket.join(companyRoom(requestedCompany));
    } else if (user.company) {
      socket.join(companyRoom(user.company.toString()));
    }

    logger.info(`GPS socket connected: user=${user._id} socket=${socket.id}`);

    socket.on("disconnect", (reason) => {
      logger.info(`GPS socket disconnected: socket=${socket.id} (${reason})`);
    });
  });

  eventBus.on("telemetry:location", (record) => {
    gpsNamespace
      .to(companyRoom(record.company.toString()))
      .emit("vehicle:location", {
        vehicle: record.vehicle,
        location: record.location,
        speed: record.speed,
        heading: record.heading,
        timestamp: record.timestamp,
      });
  });
};

module.exports = registerGpsNamespace;
