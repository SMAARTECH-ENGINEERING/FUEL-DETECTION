const mongoose = require('mongoose');
const {
  SUBSCRIPTION_PLAN_VALUES,
  SUBSCRIPTION_PLANS,
  SUBSCRIPTION_STATUS_VALUES,
  SUBSCRIPTION_STATUSES,
} = require('../constants/subscription');

const { Schema } = mongoose;

const subscriptionSchema = new Schema(
  {
    company: { type: Schema.Types.ObjectId, ref: 'Company', required: true, unique: true },
    plan: { type: String, enum: SUBSCRIPTION_PLAN_VALUES, default: SUBSCRIPTION_PLANS.FREE },
    status: { type: String, enum: SUBSCRIPTION_STATUS_VALUES, default: SUBSCRIPTION_STATUSES.TRIALING },
    trialEndsAt: { type: Date, default: null },
    currentPeriodEnd: { type: Date, default: null },
    canceledAt: { type: Date, default: null },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subscription', subscriptionSchema);
