/**
 * Rule Engine Service
 * Deterministic compliance and risk detection logic
 * Runs before AI processing to flag business state risks
 */

const RISK_THRESHOLDS = {
  GST_ANNUAL_THRESHOLD: 2000000, // 20 Lakhs INR
  MIN_RUNWAY_MONTHS: 6,
  CLIENT_CONCENTRATION_PERCENT: 60,
  CRITICAL_RUNWAY_MONTHS: 3,
  HIGH_BURN_RATIO: 0.8, // burn/revenue ratio
};

const RISK_LEVELS = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

/**
 * Check GST registration threshold risk
 * Risk if annual projected revenue > 20L and not GST registered
 */
function checkGSTRisk(bso) {
  const annualRevenue = bso.revenue * 12;
  const risks = [];

  if (annualRevenue > RISK_THRESHOLDS.GST_ANNUAL_THRESHOLD && !bso.gstRegistered) {
    risks.push({
      code: 'GST_THRESHOLD_EXCEEDED',
      level: RISK_LEVELS.HIGH,
      message: `Annual projected revenue (₹${annualRevenue.toLocaleString()}) exceeds GST threshold of ₹20L. GST registration required.`,
      metric: {
        annualRevenue,
        threshold: RISK_THRESHOLDS.GST_ANNUAL_THRESHOLD,
        gstRegistered: bso.gstRegistered,
      },
    });
  }

  return risks;
}

/**
 * Check hiring risk based on runway
 * Risk if planning to hire with runway < 6 months
 */
function checkHiringRisk(bso) {
  const risks = [];

  if (bso.hiringPlan && bso.hiringPlan > 0 && bso.runway < RISK_THRESHOLDS.MIN_RUNWAY_MONTHS) {
    const level = bso.runway < RISK_THRESHOLDS.CRITICAL_RUNWAY_MONTHS 
      ? RISK_LEVELS.CRITICAL 
      : RISK_LEVELS.HIGH;

    risks.push({
      code: 'HIRING_RUNWAY_RISK',
      level,
      message: `Planning to hire ${bso.hiringPlan} people with only ${bso.runway} months runway. Minimum recommended runway for hiring is ${RISK_THRESHOLDS.MIN_RUNWAY_MONTHS} months.`,
      metric: {
        hiringPlan: bso.hiringPlan,
        runway: bso.runway,
        minRecommendedRunway: RISK_THRESHOLDS.MIN_RUNWAY_MONTHS,
      },
    });
  }

  return risks;
}

/**
 * Check client concentration risk
 * Risk if top client accounts for > 60% of revenue
 */
function checkClientConcentrationRisk(bso) {
  const risks = [];

  if (bso.topClientPercent > RISK_THRESHOLDS.CLIENT_CONCENTRATION_PERCENT) {
    const level = bso.topClientPercent > 80 ? RISK_LEVELS.CRITICAL : RISK_LEVELS.HIGH;

    risks.push({
      code: 'CLIENT_CONCENTRATION_RISK',
      level,
      message: `Top client accounts for ${bso.topClientPercent}% of revenue. High dependency risk - recommended to diversify below ${RISK_THRESHOLDS.CLIENT_CONCENTRATION_PERCENT}%.`,
      metric: {
        topClientPercent: bso.topClientPercent,
        threshold: RISK_THRESHOLDS.CLIENT_CONCENTRATION_PERCENT,
        clientCount: bso.clients,
      },
    });
  }

  return risks;
}

/**
 * Check runway health
 * Critical warning if runway is dangerously low
 */
function checkRunwayHealth(bso) {
  const risks = [];

  if (bso.runway < RISK_THRESHOLDS.CRITICAL_RUNWAY_MONTHS) {
    risks.push({
      code: 'CRITICAL_RUNWAY',
      level: RISK_LEVELS.CRITICAL,
      message: `Runway of ${bso.runway} months is critically low. Immediate action required on burn reduction or fundraising.`,
      metric: {
        runway: bso.runway,
        burn: bso.burn,
        revenue: bso.revenue,
      },
    });
  } else if (bso.runway < RISK_THRESHOLDS.MIN_RUNWAY_MONTHS) {
    risks.push({
      code: 'LOW_RUNWAY',
      level: RISK_LEVELS.HIGH,
      message: `Runway of ${bso.runway} months is below safe threshold. Consider extending runway.`,
      metric: {
        runway: bso.runway,
        burn: bso.burn,
        revenue: bso.revenue,
      },
    });
  }

  return risks;
}

/**
 * Check burn rate health
 * Warning if burning significantly more than earning
 */
function checkBurnHealth(bso) {
  const risks = [];

  if (bso.revenue > 0) {
    const burnRatio = bso.burn / bso.revenue;
    
    if (burnRatio > RISK_THRESHOLDS.HIGH_BURN_RATIO) {
      risks.push({
        code: 'HIGH_BURN_RATIO',
        level: RISK_LEVELS.MEDIUM,
        message: `Burn rate (₹${bso.burn.toLocaleString()}) is ${(burnRatio * 100).toFixed(0)}% of revenue. Consider optimizing expenses.`,
        metric: {
          burn: bso.burn,
          revenue: bso.revenue,
          burnRatio: burnRatio.toFixed(2),
        },
      });
    }
  } else if (bso.burn > 0) {
    risks.push({
      code: 'NO_REVENUE_WITH_BURN',
      level: RISK_LEVELS.MEDIUM,
      message: `Currently burning ₹${bso.burn.toLocaleString()}/month with no revenue. Pre-revenue stage noted.`,
      metric: {
        burn: bso.burn,
        revenue: bso.revenue,
      },
    });
  }

  return risks;
}

/**
 * Check business structure compliance
 */
function checkStructureCompliance(bso) {
  const risks = [];
  const validStructures = ['sole_proprietorship', 'partnership', 'llp', 'private_limited', 'opc'];

  if (!validStructures.includes(bso.structure?.toLowerCase())) {
    risks.push({
      code: 'UNKNOWN_STRUCTURE',
      level: RISK_LEVELS.LOW,
      message: `Business structure "${bso.structure}" not recognized. Ensure proper legal setup.`,
      metric: {
        structure: bso.structure,
        validStructures,
      },
    });
  }

  // Private Limited or LLP recommended for scaling
  if (bso.revenue > 500000 && ['sole_proprietorship', 'partnership'].includes(bso.structure?.toLowerCase())) {
    risks.push({
      code: 'STRUCTURE_SCALING_RISK',
      level: RISK_LEVELS.MEDIUM,
      message: `Consider converting to LLP or Private Limited for better scaling, liability protection, and investor readiness.`,
      metric: {
        currentStructure: bso.structure,
        revenue: bso.revenue,
      },
    });
  }

  return risks;
}

/**
 * Main rule engine evaluation
 * Runs all compliance and risk checks against BSO
 * @param {Object} bso - Business State Object
 * @returns {Object} - Risk assessment result
 */
function evaluateRules(bso) {
  const allRisks = [
    ...checkGSTRisk(bso),
    ...checkHiringRisk(bso),
    ...checkClientConcentrationRisk(bso),
    ...checkRunwayHealth(bso),
    ...checkBurnHealth(bso),
    ...checkStructureCompliance(bso),
  ];

  // Sort risks by severity
  const severityOrder = {
    [RISK_LEVELS.CRITICAL]: 0,
    [RISK_LEVELS.HIGH]: 1,
    [RISK_LEVELS.MEDIUM]: 2,
    [RISK_LEVELS.LOW]: 3,
  };

  allRisks.sort((a, b) => severityOrder[a.level] - severityOrder[b.level]);

  // Categorize risks
  const criticalRisks = allRisks.filter(r => r.level === RISK_LEVELS.CRITICAL);
  const highRisks = allRisks.filter(r => r.level === RISK_LEVELS.HIGH);
  const mediumRisks = allRisks.filter(r => r.level === RISK_LEVELS.MEDIUM);
  const lowRisks = allRisks.filter(r => r.level === RISK_LEVELS.LOW);

  return {
    timestamp: new Date().toISOString(),
    totalRisks: allRisks.length,
    summary: {
      critical: criticalRisks.length,
      high: highRisks.length,
      medium: mediumRisks.length,
      low: lowRisks.length,
    },
    overallRiskLevel: criticalRisks.length > 0 
      ? RISK_LEVELS.CRITICAL 
      : highRisks.length > 0 
        ? RISK_LEVELS.HIGH 
        : mediumRisks.length > 0 
          ? RISK_LEVELS.MEDIUM 
          : RISK_LEVELS.LOW,
    risks: allRisks,
    riskCodes: allRisks.map(r => r.code),
  };
}

/**
 * Validate BSO structure
 * @param {Object} bso - Business State Object
 * @returns {Object} - Validation result
 */
function validateBSO(bso) {
  const requiredFields = [
    'role',
    'revenue',
    'burn',
    'runway',
    'clients',
    'topClientPercent',
    'gstRegistered',
    'structure',
    'goal30',
  ];

  const numericFields = ['revenue', 'burn', 'runway', 'clients', 'topClientPercent'];
  
  const errors = [];

  // Check required fields
  for (const field of requiredFields) {
    if (bso[field] === undefined || bso[field] === null) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Check numeric fields
  for (const field of numericFields) {
    if (bso[field] !== undefined && typeof bso[field] !== 'number') {
      errors.push(`Field ${field} must be a number`);
    }
    if (bso[field] !== undefined && bso[field] < 0) {
      errors.push(`Field ${field} cannot be negative`);
    }
  }

  // Validate percentage fields
  if (bso.topClientPercent !== undefined && (bso.topClientPercent < 0 || bso.topClientPercent > 100)) {
    errors.push('topClientPercent must be between 0 and 100');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

module.exports = {
  evaluateRules,
  validateBSO,
  RISK_THRESHOLDS,
  RISK_LEVELS,
};
