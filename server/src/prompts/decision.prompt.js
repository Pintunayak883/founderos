/**
 * Decision Prompt Builder
 * Constructs structured prompts for AI decision engine
 * Isolated prompt logic for maintainability
 */

const OUTPUT_SCHEMA = {
  primaryDecision: 'string - The single most important action to take in the next 30 days',
  alternative: 'string - A backup action if the primary is blocked',
  deprioritized: 'string - What the founder should consciously NOT focus on right now',
  stopDoing: 'string[] - List of activities to immediately stop',
  blindSpot: 'string - A risk or opportunity the founder may not be seeing',
};

/**
 * Build system prompt for decision AI
 * Defines the AI's role and constraints
 */
function buildSystemPrompt() {
  return `You are a strategic decision engine for startup founders. Your role is to analyze business state data and detected risks to produce actionable, sequenced founder decisions.

CRITICAL CONSTRAINTS:
- You are NOT a chatbot. Do NOT generate explanations, greetings, or conversational text.
- Output ONLY valid JSON matching the exact schema provided.
- Every decision must be specific, measurable, and executable within 30 days.
- Prioritize survival over growth when runway is critical.
- Account for all detected risks in your recommendations.
- Never suggest generic advice like "focus on customers" - be specific to the data provided.

OUTPUT SCHEMA (strict JSON):
{
  "primaryDecision": "The single most important action to take in the next 30 days",
  "alternative": "A backup action if the primary is blocked",
  "deprioritized": "What the founder should consciously NOT focus on right now",
  "stopDoing": ["Activity 1 to stop", "Activity 2 to stop"],
  "blindSpot": "A risk or opportunity the founder may not be seeing based on the data"
}

DECISION FRAMEWORK:
1. If runway < 3 months: Prioritize cash preservation and emergency measures
2. If runway 3-6 months: Balance growth with runway extension
3. If runway > 6 months: Can pursue growth initiatives
4. Always address critical risks before suggesting growth actions
5. Consider the founder's stated 30-day goal but override if survival is at stake`;
}

/**
 * Build user prompt with BSO and risk context
 * @param {Object} bso - Business State Object
 * @param {Object} riskAssessment - Output from rule engine
 */
function buildUserPrompt(bso, riskAssessment) {
  const riskSummary = riskAssessment.risks.length > 0
    ? riskAssessment.risks.map(r => `- [${r.level.toUpperCase()}] ${r.code}: ${r.message}`).join('\n')
    : 'No significant risks detected.';

  return `BUSINESS STATE OBJECT:
- Role: ${bso.role}
- Monthly Revenue: ₹${bso.revenue.toLocaleString()}
- Monthly Burn: ₹${bso.burn.toLocaleString()}
- Runway: ${bso.runway} months
- Number of Clients: ${bso.clients}
- Top Client Revenue Share: ${bso.topClientPercent}%
- Hiring Plan: ${bso.hiringPlan || 0} people
- GST Registered: ${bso.gstRegistered ? 'Yes' : 'No'}
- Business Structure: ${bso.structure}
- 30-Day Goal: ${bso.goal30}

DETECTED RISKS (from compliance engine):
Overall Risk Level: ${riskAssessment.overallRiskLevel.toUpperCase()}
Risk Count: ${riskAssessment.totalRisks} (Critical: ${riskAssessment.summary.critical}, High: ${riskAssessment.summary.high}, Medium: ${riskAssessment.summary.medium}, Low: ${riskAssessment.summary.low})

${riskSummary}

Based on the above business state and detected risks, generate the founder's optimal decision sequence.
Respond with ONLY the JSON object, no additional text.`;
}

/**
 * Build complete prompt array for OpenRouter API
 * @param {Object} bso - Business State Object
 * @param {Object} riskAssessment - Output from rule engine
 * @returns {Array} - Messages array for chat completion
 */
function buildPromptMessages(bso, riskAssessment) {
  return [
    {
      role: 'system',
      content: buildSystemPrompt(),
    },
    {
      role: 'user',
      content: buildUserPrompt(bso, riskAssessment),
    },
  ];
}

/**
 * Validate AI response against expected schema
 * @param {Object} response - Parsed AI response
 * @returns {Object} - Validation result
 */
function validateResponseSchema(response) {
  const errors = [];

  if (!response || typeof response !== 'object') {
    return { isValid: false, errors: ['Response is not a valid object'] };
  }

  // Check required string fields
  const stringFields = ['primaryDecision', 'alternative', 'deprioritized', 'blindSpot'];
  for (const field of stringFields) {
    if (typeof response[field] !== 'string' || response[field].trim() === '') {
      errors.push(`Missing or invalid field: ${field}`);
    }
  }

  // Check stopDoing array
  if (!Array.isArray(response.stopDoing)) {
    errors.push('stopDoing must be an array');
  } else if (response.stopDoing.length === 0) {
    errors.push('stopDoing array cannot be empty');
  } else if (!response.stopDoing.every(item => typeof item === 'string')) {
    errors.push('stopDoing must contain only strings');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Create fallback response when AI fails
 * @param {Object} riskAssessment - Output from rule engine
 * @returns {Object} - Fallback decision response
 */
function createFallbackResponse(riskAssessment) {
  const criticalRisks = riskAssessment.risks.filter(r => r.level === 'critical');
  const highRisks = riskAssessment.risks.filter(r => r.level === 'high');

  let primaryDecision = 'Review and address the highest priority risk identified by the compliance engine.';
  
  if (criticalRisks.length > 0) {
    primaryDecision = `URGENT: Address ${criticalRisks[0].code} - ${criticalRisks[0].message}`;
  } else if (highRisks.length > 0) {
    primaryDecision = `Priority: Address ${highRisks[0].code} - ${highRisks[0].message}`;
  }

  return {
    primaryDecision,
    alternative: 'Consult with an advisor or mentor to review current business state.',
    deprioritized: 'New feature development until core risks are addressed.',
    stopDoing: ['Ignoring compliance warnings', 'Making major financial commitments'],
    blindSpot: 'AI decision engine was unavailable. Manual review recommended.',
    _fallback: true,
  };
}

module.exports = {
  buildSystemPrompt,
  buildUserPrompt,
  buildPromptMessages,
  validateResponseSchema,
  createFallbackResponse,
  OUTPUT_SCHEMA,
};
