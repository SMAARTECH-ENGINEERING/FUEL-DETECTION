const mongoose = require("mongoose");
const {
  ALERT_TYPE_VALUES,
  ALERT_SOURCE_MODEL_VALUES,
  ALERT_SEVERITY_VALUES,
  ALERT_STATUS_VALUES,
  ALERT_STATUSES,
} = require("../constants/alert");

const alertSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Company",
      required: true,
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vehicle",
      default: null,
    },
    type: {
      type: String,
      enum: ALERT_TYPE_VALUES,
      required: true,
    },
    sourceModel: {
      type: String,
      enum: ALERT_SOURCE_MODEL_VALUES,
      required: true,
    },
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      refPath: "sourceModel",
    },
    severity: {
      type: String,
      enum: ALERT_SEVERITY_VALUES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ALERT_STATUS_VALUES,
      default: ALERT_STATUSES.UNREAD,
    },
    readBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    readAt: {
      type: Date,
      default: null,
    },
    dismissedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    dismissedAt: {
      type: Date,
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  },
);

alertSchema.index({ company: 1, createdAt: -1 });
alertSchema.index({ vehicle: 1, createdAt: -1 });
alertSchema.index({ status: 1 });
alertSchema.index({ severity: 1 });
alertSchema.index({ type: 1 });

module.exports = mongoose.model("Alert", alertSchema);
