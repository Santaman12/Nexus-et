import { z } from 'zod';
import { registerTool } from './registry.js';
import { generateGeminiImage } from '../providers/gemini-image.js';

const generateImageSchema = z.object({
  prompt: z.string().min(1).describe('Detailed description of the image to generate.'),
  aspectRatio: z
    .enum(['1:1', '16:9', '9:16', '3:4', '4:3'])
    .optional()
    .default('16:9')
    .describe('Desired aspect ratio of the generated image.'),
});

export function registerImageTools(): void {
  registerTool({
    name: 'generate_image',
    description: 'Generate an image from a text prompt and return it as a display payload.',
    risk: 'safe',
    argsSchema: generateImageSchema,
    handler: async (args) => {
      const { prompt, aspectRatio } = generateImageSchema.parse(args);
      const imageOutput = await generateGeminiImage({ prompt, aspectRatio });

      return {
        displayPayload: {
          kind: 'image',
          title: 'Generated Image',
          data: {
            url: imageOutput.dataUrl,
            mimeType: imageOutput.mimeType,
            prompt,
            model: imageOutput.model,
          },
        },
        answer: `I have generated an image for "${prompt}".`,
      };
    },
  });
}
