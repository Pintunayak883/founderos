# FounderOS Lite - Backend Server

A modular decision-intelligence backend system using a **Hybrid Decision Engine** that combines deterministic rule-based compliance checks with AI-powered decision reasoning.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      API Request (BSO)                       │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                   Decision Controller                        │
│                  (No business logic)                         │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                Decision Orchestrator Service                 │
│              (Coordinates rule + AI engines)                 │
└───────────────┬─────────────────────────┬───────────────────┘
                │                         │
                ▼                         ▼
┌───────────────────────┐   ┌───────────────────────────────┐
│   Rule Engine Service │   │    AI Decision Service        │
│   (Compliance/Risk)   │   │    (OpenRouter API)           │
│   - GST threshold     │   │    - Structured JSON output   │
│   - Hiring risk       │   │    - Low temperature (0.2)    │
│   - Client conc.      │   │    - Prompt builder module    │
│   - Runway health     │   │    - Schema validation        │
└───────────────────────┘   └───────────────────────────────┘
```

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Add your OpenRouter API key to .env
# OPENROUTER_API_KEY=your_key_here

# Start development server
npm run dev

# Or production
npm start
```

## API Endpoints

### Generate Decision
```http
POST /api/decision
Content-Type: application/json

{
  "role": "Founder",
  "revenue": 250000,
  "burn": 180000,
  "runway": 8,
  "clients": 12,
  "topClientPercent": 45,
  "hiringPlan": 2,
  "gstRegistered": true,
  "structure": "private_limited",
  "goal30": "Close 3 new enterprise deals"
}
```

**Response:**
```json
{
  "success": true,
  "timestamp": "2026-02-20T10:30:00.000Z",
  "processingTimeMs": 1250,
  "input": { ... },
  "compliance": {
    "overallRiskLevel": "medium",
    "totalRisks": 2,
    "risks": [ ... ]
  },
  "decision": {
    "primaryDecision": "Focus on closing deal with Enterprise Client X",
    "alternative": "Accelerate pipeline with existing warm leads",
    "deprioritized": "New feature development",
    "stopDoing": ["Attending low-value networking events"],
    "blindSpot": "Cash collection cycle may extend runway pressure"
  },
  "metadata": {
    "aiSuccess": true,
    "aiModel": "anthropic/claude-3-haiku"
  }
}
```

### Quick Risk Check (No AI)
```http
POST /api/decision/risk-check
```

### Health Check
```http
GET /api/decision/health
```

## Project Structure

```
server/
├── server.js                 # Entry point
├── package.json
├── .env.example
└── src/
    ├── app.js                # Express app configuration
    ├── routes/
    │   ├── index.js          # Route aggregator
    │   └── decision.routes.js
    ├── controllers/
    │   └── decision.controller.js
    ├── services/
    │   ├── ruleEngine.service.js        # Deterministic compliance
    │   ├── aiDecision.service.js        # OpenRouter AI (isolated)
    │   └── decisionOrchestrator.service.js
    ├── prompts/
    │   └── decision.prompt.js           # Prompt builder
    ├── models/
    │   └── bso.model.js                 # BSO schema
    └── agents/
        └── index.js                     # Future agent logic
```

## Switching AI Providers

The AI module is fully isolated in `aiDecision.service.js`. To switch providers:

1. Update `OPENROUTER_CONFIG` with new base URL
2. Modify `callOpenRouter()` function for provider-specific headers
3. Update environment variable names if needed

**No other files need modification.**

## Business State Object (BSO)

| Field | Type | Description |
|-------|------|-------------|
| role | string | Founder's role (CEO, CTO, Founder) |
| revenue | number | Monthly revenue in INR |
| burn | number | Monthly burn rate in INR |
| runway | number | Runway in months |
| clients | number | Number of active clients |
| topClientPercent | number | % of revenue from top client |
| hiringPlan | number | Planned hires (optional) |
| gstRegistered | boolean | GST registration status |
| structure | string | Business structure |
| goal30 | string | 30-day goal |

## Risk Detection Rules

| Risk Code | Trigger | Level |
|-----------|---------|-------|
| GST_THRESHOLD_EXCEEDED | Revenue × 12 > ₹20L & not registered | High |
| HIRING_RUNWAY_RISK | Hiring with runway < 6 months | High/Critical |
| CLIENT_CONCENTRATION_RISK | Top client > 60% revenue | High/Critical |
| CRITICAL_RUNWAY | Runway < 3 months | Critical |
| LOW_RUNWAY | Runway < 6 months | High |
| HIGH_BURN_RATIO | Burn > 80% of revenue | Medium |

## License

MIT
