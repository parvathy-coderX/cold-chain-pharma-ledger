// Shipment model - depends on mongoose

const mongoose = require("mongoose");

const shipmentSchema = new mongoose.Schema({
  shipmentId: {
    type: String,
    required: true,
    unique: true,
  },

  productName: {
    type: String,
    required: true,
  },

  origin: {
    type: String,
    required: true,
  },

  destination: {
    type: String,
    required: true,
  },

  status: {
    type: String,
    required: true,
  },

  tempRange: {
    min: Number,
    max: Number,
  },

  safeZone: {
    minLat: Number,
    maxLat: Number,
    minLng: Number,
    maxLng: Number,
  },
});

module.exports = mongoose.model("Shipment", shipmentSchema);
