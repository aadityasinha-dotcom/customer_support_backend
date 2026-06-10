import dotenv from 'dotenv';
dotenv.config();

export const config = {
	port: parseInt(process.env.PORT || '3001', 10),
	corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
	geminiApiKey: process.env.GEMINI_API_KEY || '',
	geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
} as const;

// Validate required config on startup
export function validateConfig(): void {
	if (!config.geminiApiKey) {
		console.error('❌ GEMINI_API_KEY is not set. Please add it to your .env file.');
		process.exit(1);
	}
}
