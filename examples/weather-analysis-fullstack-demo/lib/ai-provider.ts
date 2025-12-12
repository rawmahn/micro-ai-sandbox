/**
 * AI Provider Configuration
 * Supports both Anthropic API and AWS Bedrock
 */

import { anthropic } from '@ai-sdk/anthropic';
import { createAmazonBedrock } from '@ai-sdk/amazon-bedrock';
import type { LanguageModelV1 } from 'ai';

export type AIProvider = 'anthropic' | 'bedrock';
export type ModelLevel = 'haiku' | 'sonnet' | 'opus';

/**
 * Get the configured AI provider from environment
 */
export function getAIProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER?.toLowerCase();
  if (provider === 'bedrock') {
    return 'bedrock';
  }
  return 'anthropic';
}

/**
 * Get Anthropic model by level
 */
function getAnthropicModel(level: ModelLevel = 'sonnet'): LanguageModelV1 {
  const modelNames = {
    haiku: 'claude-3-5-haiku-20241022',
    sonnet: 'claude-3-5-sonnet-20241022',
    opus: 'claude-opus-4-5-20251101',
  };

  return anthropic(modelNames[level]) as LanguageModelV1;
}

/**
 * Get AWS Bedrock model by level
 */
function getBedrockModel(level: ModelLevel = 'sonnet'): LanguageModelV1 {
  const bedrock = createAmazonBedrock({
    region: process.env.AWS_REGION || 'us-east-1',
    // Credentials are automatically loaded from environment:
    // AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY
  });

  const modelIds = {
    haiku: 'global.anthropic.claude-haiku-4-5-20251001-v1:0',
    sonnet: 'global.anthropic.claude-sonnet-4-5-20250929-v1:0',
    opus: 'global.anthropic.claude-opus-4-5-20251101-v1:0',
  };

  return bedrock(modelIds[level]) as LanguageModelV1;
}

/**
 * Get AI model based on configured provider
 */
export function getAIModel(level: ModelLevel = 'sonnet'): LanguageModelV1 {
  const provider = getAIProvider();

  if (provider === 'bedrock') {
    console.log(`Using AWS Bedrock with model level: ${level}`);
    return getBedrockModel(level);
  }

  console.log(`Using Anthropic API with model level: ${level}`);
  return getAnthropicModel(level);
}

/**
 * Get model name for display purposes
 */
export function getModelName(level: ModelLevel = 'sonnet'): string {
  const names = {
    haiku: 'Claude 3.5 Haiku',
    sonnet: 'Claude 3.5 Sonnet',
    opus: 'Claude Opus 4.5',
  };

  return names[level];
}
