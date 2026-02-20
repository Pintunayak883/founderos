/**
 * Decision Routes
 * API routes for hybrid decision engine
 */

const express = require('express');
const router = express.Router();

const {
  generateDecision,
  riskCheck,
  healthCheck,
} = require('../controllers/decision.controller');

/**
 * @route   POST /api/decision
 * @desc    Generate AI-powered decision based on Business State Object
 * @access  Public (add auth middleware for production)
 * @body    {Object} BSO - Business State Object
 */
router.post('/', generateDecision);

/**
 * @route   POST /api/decision/risk-check
 * @desc    Quick rule-based risk assessment (no AI)
 * @access  Public
 * @body    {Object} BSO - Business State Object
 */
router.post('/risk-check', riskCheck);

/**
 * @route   GET /api/decision/health
 * @desc    Health check for decision engine components
 * @access  Public
 */
router.get('/health', healthCheck);

module.exports = router;
