import { Router } from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import type { Content } from '@google/genai';
import { config } from '../config.js';
import { SYSTEM_PROMPT } from '../prompts.js';

const router = Router();

const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

interface ChatMessage {
	sender: 'user' | 'ai';
	text: string;
}

interface ChatRequestBody {
	messages: ChatMessage[];
}

router.post('/', async (req: Request, res: Response): Promise<void> => {
	const { messages } = req.body as ChatRequestBody;

	// Validate input
	if (!Array.isArray(messages) || messages.length === 0) {
		res.status(400).json({ error: 'Messages array is required' });
		return;
	}

	// Format messages for Gemini API
	const contents: Content[] = messages.map((msg) => ({
		role: msg.sender === 'user' ? 'user' : 'model',
		parts: [{ text: msg.text }],
	}));

	// Set SSE headers
	res.setHeader('Content-Type', 'text/event-stream');
	res.setHeader('Cache-Control', 'no-cache');
	res.setHeader('Connection', 'keep-alive');
	res.flushHeaders();

	try {
		const stream = await ai.models.generateContentStream({
			model: config.geminiModel,
			contents,
			config: {
				systemInstruction: SYSTEM_PROMPT,
				maxOutputTokens: 1024,
			},
		});

		for await (const chunk of stream) {
			const text = chunk.text;
			if (text) {
				const data = JSON.stringify({ text });
				res.write(`data: ${data}\n\n`);
			}
		}

		res.write('data: [DONE]\n\n');
		res.end();
	} catch (error) {
		const errorMsg = error instanceof Error ? error.message : 'Unknown error';
		console.error('Chat API error:', errorMsg);

		// If headers already sent (streaming started), send error as SSE event
		if (res.headersSent) {
			res.write(`data: ${JSON.stringify({ error: errorMsg })}\n\n`);
			res.end();
		} else {
			res.status(500).json({ error: errorMsg });
		}
	}
});

export default router;
