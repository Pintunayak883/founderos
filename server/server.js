/**
 * Server Entry Point
 * Starts the Express application
 */

const app = require('./src/app');

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════╗
║           FounderOS Lite API Server                   ║
║═══════════════════════════════════════════════════════║
║  Status:    Running                                   ║
║  Port:      ${PORT.toString().padEnd(42)}║
║  Mode:      ${(process.env.NODE_ENV || 'development').padEnd(42)}║
╚═══════════════════════════════════════════════════════╝

Endpoints:
  POST /api/decision           - Generate AI decision
  POST /api/decision/risk-check - Quick risk assessment
  GET  /api/decision/health    - Service health check
  GET  /api/health             - API health check
  `);
});
