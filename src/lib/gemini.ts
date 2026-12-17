import { GoogleGenAI } from '@google/genai';

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export async function runStructuredInteraction<T>(opts: {
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  thinkingLevel?: 'low' | 'medium' | 'high';
  maxRetries?: number;
}): Promise<T> {
  const ai = getGeminiClient();
  const maxRetries = opts.maxRetries ?? 2;
  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: opts.systemInstruction,
        input: opts.input,
        generation_config: {
          thinking_level: opts.thinkingLevel ?? 'low',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: opts.schema,
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        throw new Error('Empty JSON output returned by Gemini interaction.');
      }
      return JSON.parse(raw) as T;
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Gemini structured interaction failed.');
}
