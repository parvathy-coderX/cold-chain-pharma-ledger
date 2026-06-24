// Exports router for GET /auditlogs — depends on models/AuditLog.js
const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');

router.get('/auditlogs', async (req, res) => {
  try {
    const logs = await AuditLog.find({}).sort({ timestamp: -1 }).limit(100);
    return res.status(200).json(logs);
  } catch (err) {
    return res.status(500).json({ message: 'Failed to fetch audit logs', error: err.message });
  }
});

module.exports = router;