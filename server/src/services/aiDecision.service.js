/**
 * AI Decision Service
 * Isolated AI module using OpenRouter API
 * 
 * IMPORTANT: This is the ONLY file that needs modification
 * when switching AI providers (OpenRouter -> OpenAI -> Anthropic)
 */

const {
  buildPromptMessages,
  validateResponseSchema,
  createFallbackResponse,
} = require('../prompts/decision.prompt');

// OpenRouter API configuration
const OPENROUTER_CONFIG = {
  baseUrl: 'https://openrouter.ai/api/v1/chat/completions',
  model: process.env.OPENROUTER_MODEL || 'anthropic/claude-3-haiku',
  temperature: 0.2, // Low temperature for consistent, structured output
  maxTokens: 1024,
};

/**
 * Parse AI response safely
 * Handles various formats AI might return
 * @param {string} content - Raw AI response content
 * @returns {Object} - Parsed JSON or null
 */
function parseAIResponse(content) {
  if (!content || typeof content !== 'string') {
    return null;
  }

  // Try direct JSON parse first
  try {
    return JSON.parse(content);
  } catch (e) {
    // Continue to try other methods
  }

  // Try to extract JSON from markdown code blocks
  const jsonBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonBlockMatch) {
    try {
      return JSON.parse(jsonBlockMatch[1].trim());
    } catch (e) {
      // Continue to try other methods
    }
  }

  // Try to find JSON object in the response
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch (e) {
      // Failed all parsing attempts
    }
  }

  return null;
}

/**
 * Make request to OpenRouter API
 * @param {Array} messages - Chat messages array
 * @returns {Promise<Object>} - API response
 */
async function callOpenRouter(messages) {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY environment variable is not set');
  }

  const response = await fetch(OPENROUTER_CONFIG.baseUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': process.env.APP_URL || 'http://localhost:3000',
      'X-Title': 'FounderOS Lite',
    },
    body: JSON.stringify({
      model: OPENROUTER_CONFIG.model,
      messages,
      temperature: OPENROUTER_CONFIG.temperature,
      max_tokens: OPENROUTER_CONFIG.maxTokens,
      response_format: { type: 'json_object' },
    }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`OpenRouter API error: ${response.status} - ${errorBody}`);
  }

  return response.json();
}

/**
 * Generate AI decision based on BSO and risk assessment
 * @param {Object} bso - Business State Object
 * @param {Object} riskAssessment - Output from rule engine
 * @returns {Promise<Object>} - AI decision response
 */
async function generateDecision(bso, riskAssessment) {
  const startTime = Date.now();

  try {
    // Build prompt messages
    const messages = buildPromptMessages(bso, riskAssessment);

    // Call OpenRouter API
    const apiResponse = await callOpenRouter(messages);

    // Extract content from response
    const content = apiResponse.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('Empty response from AI');
    }

    // Parse the JSON response
    const parsedResponse = parseAIResponse(content);

    if (!parsedResponse) {
      throw new Error('Failed to parse AI response as JSON');
    }

    // Validate against expected schema
    const validation = validateResponseSchema(parsedResponse);

    if (!validation.isValid) {
      console.error('AI response validation failed:', validation.errors);
      throw new Error(`Invalid AI response schema: ${validation.errors.join(', ')}`);
    }

    return {
      success: true,
      data: parsedResponse,
      metadata: {
        model: OPENROUTER_CONFIG.model,
        latencyMs: Date.now() - startTime,
        tokensUsed: apiResponse.usage?.total_tokens || null,
      },
    };
  } catch (error) {
    console.error('AI Decision error:', error.message);

    // Return fallback response based on rule engine output
    return {
      success: false,
      data: createFallbackResponse(riskAssessment),
      error: error.message,
      metadata: {
        model: OPENROUTER_CONFIG.model,
        latencyMs: Date.now() - startTime,
        fallback: true,
      },
    };
  }
}

/**
 * Health check for AI service
 * @returns {Promise<Object>} - Health status
 */
async function checkHealth() {
  const hasApiKey = !!process.env.OPENROUTER_API_KEY;

  return {
    service: 'aiDecision',
    status: hasApiKey ? 'ready' : 'misconfigured',
    config: {
      provider: 'OpenRouter',
      model: OPENROUTER_CONFIG.model,
      temperature: OPENROUTER_CONFIG.temperature,
      apiKeyConfigured: hasApiKey,
    },
  };
}

module.exports = {
  generateDecision,
  checkHealth,
  parseAIResponse,
  OPENROUTER_CONFIG,
};
