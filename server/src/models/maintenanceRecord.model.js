const mongoose = require('mongoose');
const { MAINTENANCE_TYPE_VALUES } = require('../constants/maintenance');

const { Schema } = mongoose;

const maintenanceRecordSchema = new Schema(
  {
    company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    vehicle: { type: Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    schedule: { type: Schema.Types.ObjectId, ref: 'MaintenanceSchedule', default: null },
    type: { type: String, enum: MAINTENANCE_TYPE_VALUES, required: true },
    serviceDate: { type: Date, required: true },
    odometerAtService: { type: Number, min: 0, required: true },
    cost: { type: Number, min: 0, default: null },
    vendor: { type: String, trim: true, default: null },
    notes: { type: String, trim: true, default: null },
    performedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

maintenanceRecordSchema.index({ company: 1, serviceDate: -1 });
maintenanceRecordSchema.index({ vehicle: 1, serviceDate: -1 });
maintenanceRecordSchema.index({ schedule: 1, serviceDate: -1 });

module.exports = mongoose.model('MaintenanceRecord', maintenanceRecordSchema);
