/**
 * API Routes Index
 * Central routing configuration
 */

const express = require('express');
const router = express.Router();

const decisionRoutes = require('./decision.routes');

// Decision engine routes
router.use('/decision', decisionRoutes);

// Root health check
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'FounderOS Lite API',
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
