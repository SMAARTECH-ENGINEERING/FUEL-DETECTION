const mongoose = require('mongoose');
const { SUBSCRIPTION_PLAN_VALUES } = require('../constants/subscription');

const { Schema } = mongoose;

const billingHistorySchema = new Schema(
  {
    company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
    plan: { type: String, enum: SUBSCRIPTION_PLAN_VALUES, required: true },
    amount: { type: Number, min: 0, required: true },
    currency: { type: String, trim: true, uppercase: true, default: 'USD' },
    description: { type: String, trim: true, default: null },
    billedAt: { type: Date, default: Date.now },
    recordedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
);

billingHistorySchema.index({ company: 1, billedAt: -1 });

module.exports = mongoose.model('BillingHistory', billingHistorySchema);
