import express from 'express';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;
const geminiApiKey = process.env.GEMINI_API_KEY;
const geminiApiUrl = process.env.GEMINI_API_URL || '';

app.use(express.json());
app.use(express.static(path.resolve(process.cwd(), 'dist')));

const extractTextFromGeminiResponse = (content) => {
  if (!content) return null;

  if (typeof content !== 'string') {
    content = JSON.stringify(content);
  }

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      return parsed;
    } catch {
      // ignore invalid JSON
    }
  }

  const scoreMatch = content.match(/(-?\d+(?:\.\d+)?)/);
  if (!scoreMatch) return null;

  return {
    score: Number(scoreMatch[1]),
    rationale: content.trim(),
  };
};

app.post('/api/gemini-score', async (req, res) => {
  if (!geminiApiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY is not configured in the environment.' });
  }

  if (!geminiApiUrl) {
    return res.status(500).json({ error: 'GEMINI_API_URL is not configured in the environment.' });
  }

  const { correctAnswer = '', studentAnswer = '', maxMark = 10 } = req.body || {};
  if (!correctAnswer.trim()) {
    return res.status(400).json({ error: 'Correct answer is required for Gemini scoring.' });
  }

  const prompt = `You are an exam grader. Compare the student's answer to the correct answer. Return a numeric score between 0 and ${maxMark} and a short rationale. Use the following JSON format exactly: { "score": number, "rationale": "text" }.

Correct answer:\n${correctAnswer}\n\nStudent answer:\n${studentAnswer}`;

  try {
    const headers = {
      'Content-Type': 'application/json',
    };

    if (geminiApiKey.startsWith('Bearer ')) {
      headers.Authorization = geminiApiKey;
    } else if (!geminiApiUrl.includes('?key=')) {
      headers.Authorization = `Bearer ${geminiApiKey}`;
    }

    const response = await fetch(geminiApiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        prompt: {
          text: prompt,
        },
        temperature: 0.0,
        maxOutputTokens: 256,
      }),
    });

    const responseText = await response.text();
    let data = null;
    try {
      data = responseText ? JSON.parse(responseText) : null;
    } catch {
      data = null;
    }

    if (!response.ok) {
      const errorMessage =
        data?.error || data?.message || responseText || response.statusText || 'Gemini request failed';
      return res.status(response.status).json({ error: errorMessage, raw: responseText });
    }

    let outputText = '';
    if (typeof data === 'string') {
      outputText = data;
    } else if (data && typeof data.output === 'string') {
      outputText = data.output;
    } else if (data && Array.isArray(data.output)) {
      outputText = data.output.map((item) => item.text || '').join(' ');
    } else if (data && Array.isArray(data.candidates) && data.candidates[0]) {
      if (typeof data.candidates[0].content === 'string') {
        outputText = data.candidates[0].content;
      } else if (Array.isArray(data.candidates[0].content)) {
        outputText = data.candidates[0].content.map((item) => item.text || '').join(' ');
      }
    } else if (typeof responseText === 'string') {
      outputText = responseText;
    }

    const parsed = extractTextFromGeminiResponse(outputText);
    if (!parsed || typeof parsed.score !== 'number') {
      return res.status(500).json({ error: 'Could not parse Gemini response.', raw: outputText });
    }

    res.json({ score: parsed.score, rationale: parsed.rationale, output: outputText });
  } catch (error) {
    console.error('Gemini proxy error:', error);
    res.status(500).json({ error: error?.message || 'Unknown Gemini proxy error' });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.resolve(process.cwd(), 'dist', 'index.html'));
});

app.listen(port, () => {
  console.log(`Gemini proxy server running on http://localhost:${port}`);
});
