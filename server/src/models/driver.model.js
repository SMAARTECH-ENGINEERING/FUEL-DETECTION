const mongoose = require('mongoose');
const addressSchema = require('./schemas/address.schema');
const { DRIVER_STATUS_VALUES, DRIVER_STATUSES } = require('../constants/driverStatus');

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: null },
    phone: { type: String, trim: true, default: null },
  },
  { _id: false }
);

const driverSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
    },
    licenseNumber: {
      type: String,
      required: [true, 'License number is required'],
      trim: true,
    },
    licenseClass: {
      type: String,
      trim: true,
      default: null,
    },
    licenseExpiry: {
      type: Date,
      required: [true, 'License expiry date is required'],
    },
    dateOfBirth: {
      type: Date,
      default: null,
    },
    address: {
      type: addressSchema,
      default: () => ({}),
    },
    emergencyContact: {
      type: emergencyContactSchema,
      default: () => ({}),
    },
    status: {
      type: String,
      enum: DRIVER_STATUS_VALUES,
      default: DRIVER_STATUSES.ACTIVE,
    },
    photoUrl: {
      type: String,
      default: null,
    },
    assignedVehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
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

driverSchema.index({ user: 1 }, { unique: true });
driverSchema.index({ licenseNumber: 1 }, { unique: true });
driverSchema.index({ company: 1 });
driverSchema.index({ status: 1 });
driverSchema.index({ assignedVehicle: 1 });

module.exports = mongoose.model('Driver', driverSchema);
