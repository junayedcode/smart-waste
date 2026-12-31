import { env, integrations } from './env';

export const geminiConfig = {
  configured: integrations.gemini,
  apiKey: env.geminiApiKey,
  model: env.geminiModel,
  endpoint: (model: string) =>
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
};
