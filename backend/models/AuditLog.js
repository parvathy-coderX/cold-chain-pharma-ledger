// AuditLog model - depends on mongoose

const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  eventType: {
    type: String,
    required: true,
  },

  shipmentId: {
    type: String,
  },

  details: {
    type: String,
    required: true,
  },

  timestamp: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("AuditLog", auditLogSchema);
