const mongoose = require('mongoose');
const {
  MAINTENANCE_TYPE_VALUES,
  MAINTENANCE_SCHEDULE_STATUSES,
  MAINTENANCE_SCHEDULE_STATUS_VALUES,
} = require('../constants/maintenance');

const { Schema } = mongoose;

const maintenanceScheduleSchema = new Schema(
  {
    company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    vehicle: { type: Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    type: { type: String, enum: MAINTENANCE_TYPE_VALUES, required: true },
    intervalKm: { type: Number, min: 1, default: null },
    intervalDays: { type: Number, min: 1, default: null },
    lastServiceOdometer: { type: Number, min: 0, default: null },
    lastServiceDate: { type: Date, default: null },
    nextDueOdometer: { type: Number, min: 0, default: null },
    nextDueDate: { type: Date, default: null },
    dueAlertedAt: { type: Date, default: null },
    status: {
      type: String,
      enum: MAINTENANCE_SCHEDULE_STATUS_VALUES,
      default: MAINTENANCE_SCHEDULE_STATUSES.ACTIVE,
    },
    notes: { type: String, trim: true, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

maintenanceScheduleSchema.index({ company: 1, status: 1 });
maintenanceScheduleSchema.index({ vehicle: 1, status: 1 });

module.exports = mongoose.model('MaintenanceSchedule', maintenanceScheduleSchema);
