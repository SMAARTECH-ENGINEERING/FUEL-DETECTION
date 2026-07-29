const mongoose = require('mongoose');
const { AUDIT_ACTION_VALUES } = require('../constants/auditLog');

const { Schema } = mongoose;

const auditLogSchema = new Schema(
  {
    company: { type: Schema.Types.ObjectId, ref: 'Company', default: null },
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    action: { type: String, enum: AUDIT_ACTION_VALUES, required: true },
    resource: { type: String, required: true },
    resourceId: { type: String, default: null },
    method: { type: String, required: true },
    path: { type: String, required: true },
    statusCode: { type: Number, required: true },
    requestBody: { type: Schema.Types.Mixed, default: null },
    ipAddress: { type: String, default: null },
    userAgent: { type: String, default: null },
    // Free-form extra context that doesn't fit the fixed fields above — e.g.
    // the attempted email on a login_failed entry, where there's no user id.
    metadata: { type: Schema.Types.Mixed, default: null },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

auditLogSchema.index({ company: 1, createdAt: -1 });
auditLogSchema.index({ user: 1, createdAt: -1 });
auditLogSchema.index({ resource: 1, createdAt: -1 });
auditLogSchema.index({ action: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
