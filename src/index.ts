import express from 'express';
import cors from 'cors';
import { config, validateConfig } from './config.js';
import chatRouter from './routes/chat.js';

// Validate environment on startup
validateConfig();

const app = express();

// Middleware
app.use(cors({
	origin: config.corsOrigin,
	methods: ['GET', 'POST'],
	allowedHeaders: ['Content-Type'],
}));
app.use(express.json());

// Routes
app.get('/api/health', (_req, res) => {
	res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/chat', chatRouter);

// Start server
app.listen(config.port, () => {
	console.log(`\n🚀 Backend server running at http://localhost:${config.port}`);
	console.log(`   Health check: http://localhost:${config.port}/api/health`);
	console.log(`   Chat endpoint: POST http://localhost:${config.port}/api/chat`);
	console.log(`   CORS origin: ${config.corsOrigin}\n`);
});
