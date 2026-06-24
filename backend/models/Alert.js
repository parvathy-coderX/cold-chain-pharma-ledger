// Alert model - depends on mongoose

const mongoose = require("mongoose");

const alertSchema = new mongoose.Schema({
  shipmentId: {
    type: String,
    required: true,
  },

  type: {
    type: String,
    enum: ["temperature", "geofence", "humidity"],
    required: true,
  },

  message: {
    type: String,
    required: true,
  },

  severity: {
    type: String,
    enum: ["warning", "critical"],
    required: true,
  },

  timestamp: {
    type: Date,
    default: Date.now,
  },

  resolved: {
    type: Boolean,
    default: false,
  },
});

module.exports = mongoose.model("Alert", alertSchema);
