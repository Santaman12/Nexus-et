import { config } from '../config.js';
import { ProviderError } from './errors.js';

export interface GenerateGeminiImageInput {
  prompt: string;
  aspectRatio?: '1:1' | '16:9' | '9:16' | '3:4' | '4:3';
}

export interface GeneratedImageOutput {
  dataUrl: string;
  mimeType: string;
  model: string;
}

export async function generateGeminiImage(
  input: GenerateGeminiImageInput,
): Promise<GeneratedImageOutput> {
  if (!config.geminiApiKey) {
    throw new ProviderError(
      503,
      'provider-not-configured',
      'GEMINI_API_KEY is not configured on the backend.',
    );
  }

  const promptText = input.prompt.trim();
  if (!promptText) {
    throw new ProviderError(400, 'invalid-prompt', 'Image prompt cannot be empty.');
  }

  const aspectRatio = input.aspectRatio ?? '16:9';
  const model = 'gemini-2.5-flash-image';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: promptText }],
        },
      ],
      generationConfig: {
        responseModalities: ['IMAGE', 'TEXT'],
        imageConfig: {
          aspectRatio,
        },
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    const status = response.status === 429 || response.status === 503 ? 503 : response.status;
    throw new ProviderError(
      status,
      'image-generation-failed',
      `Gemini image request failed (${response.status}): ${errorText || response.statusText}`,
    );
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { mimeType?: string; data?: string };
        }>;
      };
    }>;
  };

  const parts = payload.candidates?.[0]?.content?.parts ?? [];
  const imagePart = parts.find(
    (part) => part.inlineData?.data && part.inlineData.mimeType?.startsWith('image/'),
  );

  if (!imagePart?.inlineData?.data || !imagePart.inlineData.mimeType) {
    throw new ProviderError(
      502,
      'empty-image-response',
      'Gemini did not return an image for this prompt.',
    );
  }

  const mimeType = imagePart.inlineData.mimeType;
  const dataUrl = `data:${mimeType};base64,${imagePart.inlineData.data}`;

  return {
    dataUrl,
    mimeType,
    model,
  };
}
