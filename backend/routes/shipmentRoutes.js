// Exports router for GET /shipments — depends on models/Shipment.js
const express = require('express');
const router = express.Router();
const Shipment = require('../models/Shipment');

router.get('/shipments', async (req, res) => {
  try {
    const shipments = await Shipment.find({});
    return res.status(200).json(shipments);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch shipments', error: err.message });
  }
});

module.exports = router;