const mongoose = require("mongoose");
const {
  SUBSCRIPTION_PLAN_VALUES,
  SUBSCRIPTION_PLANS,
} = require("../constants/subscriptionPlans");
const addressSchema = require("./schemas/address.schema");

const companySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
      maxlength: 150,
    },
    email: {
      type: String,
      required: [true, "Company email is required"],
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
      default: null,
    },
    registrationNumber: {
      type: String,
      trim: true,
      default: null,
    },
    industry: {
      type: String,
      trim: true,
      default: null,
    },
    address: {
      type: addressSchema,
      default: () => ({}),
    },
    subscriptionPlan: {
      type: String,
      enum: SUBSCRIPTION_PLAN_VALUES,
      default: SUBSCRIPTION_PLANS.TRIAL,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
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
  },
);

companySchema.index({ name: 1 }, { unique: true });
companySchema.index({ email: 1 }, { unique: true });
companySchema.index({ isActive: 1 });
companySchema.index({ subscriptionPlan: 1 });

module.exports = mongoose.model("Company", companySchema);
