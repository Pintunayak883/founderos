/**
 * Decision Controller
 * Clean controller with no business logic
 * Delegates all processing to services
 */

const {
  processDecision,
  quickRiskCheck,
  getSystemHealth,
} = require('../services/decisionOrchestrator.service');

/**
 * POST /api/decision
 * Generate full decision based on BSO
 */
async function generateDecision(req, res, next) {
  try {
    const bso = req.body;

    if (!bso || Object.keys(bso).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'EMPTY_REQUEST',
        message: 'Business State Object (BSO) is required in request body',
      });
    }

    const result = await processDecision(bso);

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/decision/risk-check
 * Quick risk assessment without AI
 */
function riskCheck(req, res, next) {
  try {
    const bso = req.body;

    if (!bso || Object.keys(bso).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'EMPTY_REQUEST',
        message: 'Business State Object (BSO) is required in request body',
      });
    }

    const result = quickRiskCheck(bso);

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/decision/health
 * System health check
 */
async function healthCheck(req, res, next) {
  try {
    const health = await getSystemHealth();
    const statusCode = health.status === 'healthy' ? 200 : 503;
    return res.status(statusCode).json(health);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  generateDecision,
  riskCheck,
  healthCheck,
};
