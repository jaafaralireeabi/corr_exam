export const parseGeminiResponse = (rawText) => {
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[0]);
    } catch {
      // ignore invalid JSON and fall back to regex extraction
    }
  }

  const scoreMatch = rawText.match(/(-?\d+(?:\.\d+)?)/);
  if (!scoreMatch) {
    return null;
  }

  return {
    score: Number(scoreMatch[1]),
    rationale: rawText.trim(),
  };
};

export const scoreWithGemini = async (correctAnswer, studentAnswer, maxMark) => {
  const response = await fetch('/api/gemini-score', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      correctAnswer,
      studentAnswer,
      maxMark: Number(maxMark),
    }),
  });

  const responseText = await response.text();
  let data;
  try {
    data = responseText ? JSON.parse(responseText) : {};
  } catch {
    data = { raw: responseText };
  }

  if (!response.ok) {
    throw new Error(data.error || responseText || 'Gemini scoring failed');
  }

  const parsed = parseGeminiResponse(data.output || data.text || responseText || JSON.stringify(data));
  const score = parsed?.score ?? data.score;
  const rationale = parsed?.rationale || data.rationale || '';

  if (typeof score !== 'number' || Number.isNaN(score)) {
    throw new Error('Gemini returned an invalid score. Please try again.');
  }

  return {
    score: Math.max(0, Math.min(Number(maxMark), score)),
    rationale
  };
};