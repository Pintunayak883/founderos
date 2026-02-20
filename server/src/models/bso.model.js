/**
 * Business State Object (BSO) Model
 * Defines the schema and types for BSO
 */

/**
 * BSO Schema Definition
 * @typedef {Object} BusinessStateObject
 * @property {string} role - Founder's role (e.g., 'CEO', 'CTO', 'Founder')
 * @property {number} revenue - Monthly revenue in INR
 * @property {number} burn - Monthly burn rate in INR
 * @property {number} runway - Runway in months
 * @property {number} clients - Number of active clients
 * @property {number} topClientPercent - Percentage of revenue from top client (0-100)
 * @property {number} [hiringPlan] - Number of planned hires
 * @property {boolean} gstRegistered - GST registration status
 * @property {string} structure - Business structure (sole_proprietorship, partnership, llp, private_limited, opc)
 * @property {string} goal30 - 30-day goal description
 */

const BSO_SCHEMA = {
  role: { type: 'string', required: true },
  revenue: { type: 'number', required: true, min: 0 },
  burn: { type: 'number', required: true, min: 0 },
  runway: { type: 'number', required: true, min: 0 },
  clients: { type: 'number', required: true, min: 0 },
  topClientPercent: { type: 'number', required: true, min: 0, max: 100 },
  hiringPlan: { type: 'number', required: false, min: 0 },
  gstRegistered: { type: 'boolean', required: true },
  structure: { type: 'string', required: true },
  goal30: { type: 'string', required: true },
};

const VALID_STRUCTURES = [
  'sole_proprietorship',
  'partnership',
  'llp',
  'private_limited',
  'opc',
];

const VALID_ROLES = [
  'Founder',
  'Co-Founder',
  'CEO',
  'CTO',
  'COO',
  'CFO',
  'Managing Director',
  'Partner',
];

/**
 * Create a sample BSO for testing
 * @returns {BusinessStateObject}
 */
function createSampleBSO() {
  return {
    role: 'Founder',
    revenue: 250000,
    burn: 180000,
    runway: 8,
    clients: 12,
    topClientPercent: 45,
    hiringPlan: 2,
    gstRegistered: true,
    structure: 'private_limited',
    goal30: 'Close 3 new enterprise deals and reduce burn by 15%',
  };
}

module.exports = {
  BSO_SCHEMA,
  VALID_STRUCTURES,
  VALID_ROLES,
  createSampleBSO,
};
