import { Router } from 'express';
import { handleChat, chatHealth } from '../controllers/chat.controller';

const router = Router();

// GET /api/chat/health — check AI provider status (no auth needed)
router.get('/health', chatHealth);

// POST /api/chat — send message to Gemini AI (no auth needed)
router.post('/', handleChat);

export default router;
