import { geminiConfig } from '../config/gemini';
import { CategoryModel } from '../models/Category';
import { ServiceAreaModel } from '../models/ServiceArea';
import { ApiError } from '../utils/apiError';

export interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

function buildSystemPrompt(categories: Array<{ name: string; description: string; pricePerKg: number; acceptedItems: string[] }>, areas: Array<{ name: string; city: string }>) {
  const categoryList = categories.length
    ? categories
        .map(
          (c) =>
            `- ${c.name} (৳${c.pricePerKg}/kg): ${c.description}${
              c.acceptedItems?.length ? ` Accepted examples: ${c.acceptedItems.join(', ')}.` : ''
            }`
        )
        .join('\n')
    : '- No active waste categories are currently configured.';

  const areaList = areas.length
    ? areas.map((a) => `- ${a.name}, ${a.city}`).join('\n')
    : '- No active service areas are currently configured.';

  return [
    'You are the Smart Waste Collection & Recycling Platform assistant.',
    'Be friendly, practical, concise, and grounded in the facts below.',
    '',
    'ACTIVE WASTE CATEGORIES & SAVED PRICES (BDT per kg):',
    categoryList,
    '',
    'ACTIVE SERVICE AREAS:',
    areaList,
    '',
    'PLATFORM WORKFLOW (exact order):',
    '1. Customer submits a pickup request (status REQUESTED, payment UNPAID).',
    '2. Admin approves and assigns an active Operator (APPROVED) or rejects with a reason (REJECTED).',
    '3. Operator confirms the pickup schedule (SCHEDULED).',
    '4. Operator records actual collected weight and proof image (COLLECTED); backend calculates the final fee from saved price/kg.',
    '5. Operator sends the payment request (AWAITING_PAYMENT).',
    '6. Customer pays through SSLCommerz; only server-side gateway verification marks the payment PAID and request PAID.',
    '7. Operator records recyclable and non-recyclable weight, then completes processing (COMPLETED).',
    'Customers may cancel only before collection starts.',
    '',
    'STRICT RULES:',
    '- Never invent user requests, payments, transactions, account details, platform statistics, or prices not listed above.',
    '- If asked about a specific user’s requests, payments, or account data, explain that you cannot access personal records and point them to their dashboard.',
    '- If asked about statistics, say you do not have live platform statistics and do not guess numbers.',
    '- Suggest only the active categories listed above and clearly say when a waste type is not currently accepted.',
    '- Never claim to have created a pickup request or processed a payment.',
  ].join('\n');
}

export async function chatWithAssistant(message: string, history: ChatMessageInput[] = []) {
  if (!geminiConfig.configured) {
    throw ApiError.serviceUnavailable(
      'AI assistant is not configured. Set GEMINI_API_KEY (and optional GEMINI_MODEL) in smart-waste-server/.env to enable it.'
    );
  }

  const [categories, areas] = await Promise.all([
    CategoryModel.find({ active: true }).select('name description pricePerKg acceptedItems').lean(),
    ServiceAreaModel.find({ active: true }).select('name city').lean(),
  ]);

  const contents = [
    ...history.slice(-10).map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.text.slice(0, 1000) }],
    })),
    { role: 'user', parts: [{ text: message.slice(0, 1500) }] },
  ];

  const response = await fetch(
    geminiConfig.endpoint(geminiConfig.model),
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiConfig.apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: buildSystemPrompt(categories, areas) }] },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 600 },
      }),
    }
  );

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('[Gemini API Error]', response.status, detail.slice(0, 500));
    throw ApiError.serviceUnavailable('The AI assistant is temporarily unavailable. Please try again shortly.');
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const reply = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim();
  if (!reply) throw ApiError.serviceUnavailable('The AI assistant returned an empty response');
  return { reply };
}
