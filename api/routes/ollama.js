import express from 'express';
import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const router = express.Router();

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

router.post('/chat', async (req, res) => {
    const { question } = req.body;

    try {
        const completion = await openai.chat.completions.create({
            model: "gpt-3.5-turbo", // You can choose a different model like "gpt-4" if you have access
            messages: [{ role: "user", content: question }],
        });

        res.json({ response: completion.choices[0].message.content });
    } catch (error) {
        console.error('Error from OpenAI:', error);
        res.status(500).json({ error: 'Failed to get response from OpenAI' });
    }
});

export default router;