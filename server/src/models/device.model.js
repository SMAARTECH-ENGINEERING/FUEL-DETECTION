const mongoose = require('mongoose');
const { DEVICE_TYPE_VALUES } = require('../constants/deviceType');
const { DEVICE_STATUS_VALUES, DEVICE_STATUSES } = require('../constants/deviceStatus');

const deviceSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      default: null,
    },
    deviceType: {
      type: String,
      enum: DEVICE_TYPE_VALUES,
      required: [true, 'Device type is required'],
    },
    serialNumber: {
      type: String,
      required: [true, 'Serial number is required'],
      trim: true,
    },
    imei: {
      type: String,
      trim: true,
      default: null,
    },
    simNumber: {
      type: String,
      trim: true,
      default: null,
    },
    manufacturer: {
      type: String,
      trim: true,
      default: null,
    },
    model: {
      type: String,
      trim: true,
      default: null,
    },
    firmwareVersion: {
      type: String,
      trim: true,
      default: null,
    },
    status: {
      type: String,
      enum: DEVICE_STATUS_VALUES,
      default: DEVICE_STATUSES.ACTIVE,
    },
    installedAt: {
      type: Date,
      default: null,
    },
    apiKeyHash: {
      type: String,
      select: false,
      default: null,
    },
    apiKeyGeneratedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

deviceSchema.index({ serialNumber: 1 }, { unique: true });
// Partial index, not sparse — sparse only excludes fields that are absent,
// but imei defaults to explicit null, which sparse would still collide on
// (the exact bug fixed in Module 7's vehicle.vin index).
deviceSchema.index({ imei: 1 }, { unique: true, partialFilterExpression: { imei: { $type: 'string' } } });
deviceSchema.index(
  { apiKeyHash: 1 },
  { unique: true, partialFilterExpression: { apiKeyHash: { $type: 'string' } } }
);
deviceSchema.index({ company: 1 });
deviceSchema.index({ vehicle: 1 });
deviceSchema.index({ status: 1 });

module.exports = mongoose.model('Device', deviceSchema);
