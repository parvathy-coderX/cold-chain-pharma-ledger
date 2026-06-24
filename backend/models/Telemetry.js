// Telemetry model - depends on mongoose

const mongoose = require("mongoose");

const telemetrySchema = new mongoose.Schema({
  shipmentId: {
    type: String,
    required: true,
  },

  temperature: {
    type: Number,
    required: true,
  },

  humidity: {
    type: Number,
    required: true,
  },

  location: {
    lat: Number,
    lng: Number,
  },

  timestamp: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Telemetry", telemetrySchema);
