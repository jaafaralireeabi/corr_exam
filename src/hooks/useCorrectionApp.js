import { useState } from 'react';
import { extractTextFromImages } from '../utils/ocr';
import { scoreWithGemini } from '../utils/gemini';
import { handleStudentAnswerUpload, handleAnswerKeyUpload } from '../utils/fileUtils';

export const useCorrectionApp = () => {
  const [tableTitle, setTableTitle] = useState('Correction Table');
  const [studentName, setStudentName] = useState('');
  const [studentAnswer, setStudentAnswer] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [answerKeyFileName, setAnswerKeyFileName] = useState('');
  const [maxMark, setMaxMark] = useState(10);
  const [mark, setMark] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [entries, setEntries] = useState([]);
  const [studentAnswerPreviews, setStudentAnswerPreviews] = useState([]);
  const [ocrStatus, setOcrStatus] = useState('');
  const [ocrProgress, setOcrProgress] = useState(0);
  const [isExtracting, setIsExtracting] = useState(false);
  const [useGemini, setUseGemini] = useState(false);
  const [geminiLoading, setGeminiLoading] = useState(false);
  const [geminiRationale, setGeminiRationale] = useState('');

  const normalizeText = (text) =>
    text
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s]+/g, '')
      .replace(/\s+/g, ' ');

  const computeMark = () => {
    const correct = normalizeText(correctAnswer);
    const answer = normalizeText(studentAnswer);

    if (!correct) {
      setFeedback('Enter or attach the answer key to compute a mark.');
      return 0;
    }

    if (!answer) {
      if (studentAnswerPreviews.length > 0) {
        setFeedback('Student answer sheets attached as images. Manual review may be needed.');
      } else {
        setFeedback('No answer text provided. Mark is 0.');
      }
      return 0;
    }

    if (answer === correct) {
      setFeedback('Exact match. Full mark awarded.');
      return Number(maxMark);
    }

    const correctWords = correct.split(' ').filter(Boolean);
    const answerWords = new Set(answer.split(' ').filter(Boolean));

    const matchCount = correctWords.filter((word) => answerWords.has(word)).length;
    const rawScore = Math.round((matchCount / correctWords.length) * Number(maxMark));
    const limitedScore = Math.max(0, Math.min(Number(maxMark), rawScore));

    setFeedback(
      `Matched ${matchCount}/${correctWords.length} key term(s). Estimated mark: ${limitedScore}.`
    );
    return limitedScore;
  };

  const handleCorrect = async () => {
    if (useGemini) {
      await handleGeminiScoring();
    } else {
      setMark(computeMark());
    }
  };

  const handleGeminiScoring = async () => {
    if (!studentName.trim()) {
      setFeedback('Enter the student name before scoring with Gemini.');
      return;
    }

    if (!correctAnswer.trim()) {
      setFeedback('Enter or load the correct answer text before using Gemini scoring.');
      return;
    }

    setGeminiLoading(true);
    setFeedback('Scoring with Gemini…');
    setGeminiRationale('');

    try {
      const result = await scoreWithGemini(correctAnswer, studentAnswer, maxMark);
      setMark(result.score);
      setGeminiRationale(result.rationale);
      setFeedback(`Gemini score: ${result.score}.`);
    } catch (error) {
      console.error('Gemini scoring error:', error);
      setFeedback(`Gemini scoring failed: ${error.message}`);
    } finally {
      setGeminiLoading(false);
    }
  };

  const handleAddEntry = () => {
    const computedMark = computeMark();
    const entry = {
      id: Date.now(),
      name: studentName.trim() || 'Unnamed',
      answer:
        studentAnswer.trim() ||
        (studentAnswerPreviews.length > 0 ? 'Answer sheet images attached' : '-'),
      mark: computedMark,
      status:
        computedMark === Number(maxMark)
          ? 'Full'
          : computedMark > 0
          ? 'Partial'
          : studentAnswerPreviews.length > 0
          ? 'Attached'
          : 'Needs review',
    };

    setEntries((current) => [entry, ...current]);
    setMark(computedMark);
    setFeedback(`Added entry for "${entry.name}" with mark ${entry.mark}.`);
  };

  const handleExtractText = async () => {
    setIsExtracting(true);
    try {
      const result = await extractTextFromImages(studentAnswerPreviews, setOcrStatus, setOcrProgress);
      if (result.success) {
        setStudentAnswer((current) =>
          current ? `${current}\n${result.extractedText}` : result.extractedText
        );
      }
      setFeedback(result.message);
      setOcrStatus(result.success ? 'OCR complete.' : 'No text found.');
    } catch (error) {
      setFeedback(error.message);
      setOcrStatus('OCR error.');
    } finally {
      setIsExtracting(false);
    }
  };

  const onStudentAnswerUpload = (event) => {
    const previews = handleStudentAnswerUpload(event);
    setStudentAnswerPreviews(previews);
  };

  const onAnswerKeyUpload = (event) => {
    handleAnswerKeyUpload(event, setCorrectAnswer, setAnswerKeyFileName);
  };

  const clearImagePreviews = () => {
    setStudentAnswerPreviews([]);
  };

  return {
    // State
    tableTitle,
    setTableTitle,
    studentName,
    setStudentName,
    studentAnswer,
    setStudentAnswer,
    correctAnswer,
    setCorrectAnswer,
    answerKeyFileName,
    maxMark,
    setMaxMark,
    mark,
    feedback,
    entries,
    studentAnswerPreviews,
    ocrStatus,
    ocrProgress,
    isExtracting,
    useGemini,
    setUseGemini,
    geminiLoading,
    geminiRationale,

    // Actions
    handleCorrect,
    handleAddEntry,
    handleExtractText,
    onStudentAnswerUpload,
    onAnswerKeyUpload,
    clearImagePreviews,
  };
};