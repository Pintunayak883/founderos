/**
 * Decision Orchestrator Service
 * Combines rule-based compliance checks with AI decision engine
 * Central coordination point for the hybrid decision system
 */

const { evaluateRules, validateBSO } = require('./ruleEngine.service');
const { generateDecision } = require('./aiDecision.service');

/**
 * Process business state through hybrid decision engine
 * @param {Object} bso - Business State Object
 * @returns {Promise<Object>} - Combined decision response
 */
async function processDecision(bso) {
  const startTime = Date.now();

  // Step 1: Validate BSO
  const validation = validateBSO(bso);
  if (!validation.isValid) {
    return {
      success: false,
      error: 'INVALID_BSO',
      details: validation.errors,
      timestamp: new Date().toISOString(),
    };
  }

  // Step 2: Run rule-based compliance checks
  const riskAssessment = evaluateRules(bso);

  // Step 3: Generate AI decision with risk context
  const aiResult = await generateDecision(bso, riskAssessment);

  // Step 4: Combine and format response
  const response = {
    success: true,
    timestamp: new Date().toISOString(),
    processingTimeMs: Date.now() - startTime,
    
    // Input context
    input: {
      role: bso.role,
      goal30: bso.goal30,
      runway: bso.runway,
      revenue: bso.revenue,
      burn: bso.burn,
    },

    // Rule engine output
    compliance: {
      overallRiskLevel: riskAssessment.overallRiskLevel,
      totalRisks: riskAssessment.totalRisks,
      summary: riskAssessment.summary,
      risks: riskAssessment.risks,
    },

    // AI decision output
    decision: aiResult.data,

    // Metadata
    metadata: {
      aiSuccess: aiResult.success,
      aiFallback: aiResult.metadata?.fallback || false,
      aiModel: aiResult.metadata?.model,
      aiLatencyMs: aiResult.metadata?.latencyMs,
      tokensUsed: aiResult.metadata?.tokensUsed,
    },
  };

  // Add warning if AI failed
  if (!aiResult.success) {
    response.warnings = [
      {
        code: 'AI_FALLBACK',
        message: 'AI decision engine unavailable. Using rule-based fallback.',
        error: aiResult.error,
      },
    ];
  }

  return response;
}

/**
 * Quick risk assessment without AI
 * Useful for real-time validation or preview
 * @param {Object} bso - Business State Object
 * @returns {Object} - Risk assessment only
 */
function quickRiskCheck(bso) {
  const validation = validateBSO(bso);
  if (!validation.isValid) {
    return {
      success: false,
      error: 'INVALID_BSO',
      details: validation.errors,
    };
  }

  const riskAssessment = evaluateRules(bso);

  return {
    success: true,
    timestamp: new Date().toISOString(),
    riskAssessment,
  };
}

/**
 * Get system health status
 * @returns {Promise<Object>} - Health status of all components
 */
async function getSystemHealth() {
  const { checkHealth: checkAIHealth } = require('./aiDecision.service');

  const aiHealth = await checkAIHealth();

  return {
    service: 'decisionOrchestrator',
    status: aiHealth.status === 'ready' ? 'healthy' : 'degraded',
    components: {
      ruleEngine: {
        status: 'ready',
        description: 'Deterministic compliance and risk detection',
      },
      aiDecision: aiHealth,
    },
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  processDecision,
  quickRiskCheck,
  getSystemHealth,
};
