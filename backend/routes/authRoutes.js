// Exports router for POST /login — depends on nothing (hardcoded credentials, no DB).

const express = require('express');
const router = express.Router();

const VALID_USERNAME = 'admin';
const VALID_PASSWORD = 'pharma123';
const FAKE_TOKEN = 'fake-token-coldchain-2024';

router.post('/login', (req, res) => {
  const { username, password } = req.body;
  if (username === VALID_USERNAME && password === VALID_PASSWORD) {
    return res.status(200).json({ token: FAKE_TOKEN, user: { username } });
  }
  return res.status(401).json({ message: 'Invalid credentials' });
});

module.exports = router;
