const mongoose = require('mongoose');
const { DEFAULT_SETTINGS } = require('../constants/settings');

const { Schema } = mongoose;

const settingsSchema = new Schema(
  {
    company: { type: Schema.Types.ObjectId, ref: 'Company', required: true, unique: true },
    fuelEventThresholdPercent: { type: Number, min: 1, max: 50, default: DEFAULT_SETTINGS.fuelEventThresholdPercent },
    theftHighSeverityDropPercent: {
      type: Number,
      min: 1,
      max: 100,
      default: DEFAULT_SETTINGS.theftHighSeverityDropPercent,
    },
    theftStationaryDistanceKm: { type: Number, min: 0, max: 10, default: DEFAULT_SETTINGS.theftStationaryDistanceKm },
    theftStationarySpeedKmh: { type: Number, min: 0, max: 50, default: DEFAULT_SETTINGS.theftStationarySpeedKmh },
    timezone: { type: String, default: DEFAULT_SETTINGS.timezone },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
