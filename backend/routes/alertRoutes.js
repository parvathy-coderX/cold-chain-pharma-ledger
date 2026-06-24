// Exports router for GET /alerts — depends on models/Alert.js
const express = require('express');
const router = express.Router();
const Alert = require('../models/Alert');

router.get('/alerts', async (req, res) => {
  try {
    const alerts = await Alert.find({}).sort({ timestamp: -1 });
    return res.status(200).json(alerts);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch alerts', error: err.message });
  }
});

module.exports = router;