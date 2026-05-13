import { createWorker } from 'tesseract.js';

export const preprocessImage = (imageUrl) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;

      for (let i = 0; i < data.length; i += 4) {
        const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
        const threshold = 127;
        const value = gray > threshold ? 255 : 0;
        data[i] = value;
        data[i + 1] = value;
        data[i + 2] = value;
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.src = imageUrl;
  });
};

export const extractTextFromImages = async (studentAnswerPreviews, setOcrStatus, setOcrProgress) => {
  if (studentAnswerPreviews.length === 0) {
    throw new Error('Attach student answer images first to extract text.');
  }

  setOcrStatus('Preparing OCR engine for Arabic and English...');
  setOcrProgress(0);

  const worker = createWorker({
    logger: (message) => {
      if (message.status === 'recognizing text' && message.progress != null) {
        setOcrProgress(Math.round(message.progress * 100));
        setOcrStatus('Extracting text from images...');
      }
    },
  });

  try {
    setOcrStatus('Loading OCR language models...');
    await worker.load();
    await worker.loadLanguage('ara+eng');
    await worker.initialize('ara+eng');

    let extracted = '';
    let failedImages = [];

    for (let i = 0; i < studentAnswerPreviews.length; i++) {
      const preview = studentAnswerPreviews[i];
      setOcrStatus(`Processing image ${i + 1} of ${studentAnswerPreviews.length}: ${preview.name}`);

      try {
        setOcrProgress((i / studentAnswerPreviews.length) * 100);
        const preprocessed = await preprocessImage(preview.url);
        const { data } = await worker.recognize(preprocessed);
        const text = data.text.trim();
        if (text) {
          extracted += `${text}\n`;
        } else {
          failedImages.push(preview.name);
        }
      } catch (imgError) {
        console.error(`Failed to process ${preview.name}:`, imgError);
        failedImages.push(preview.name);
      }
    }

    await worker.terminate();

    if (extracted.trim()) {
      return {
        success: true,
        extractedText: extracted.trim(),
        failedImages,
        message: failedImages.length > 0
          ? `Text extraction completed. ${failedImages.length} image(s) produced no readable text.`
          : 'Text extraction completed. Review the extracted answer text.'
      };
    } else {
      return {
        success: false,
        message: 'No readable text extracted from images. Try: clearer/higher resolution images, better lighting, or correct page orientation.',
        failedImages
      };
    }
  } catch (error) {
    console.error('OCR Error:', error);

    let errorMsg = 'OCR processing failed. ';
    if (error.message.includes('timeout')) {
      errorMsg += 'Request timed out. Please try with fewer or smaller images.';
    } else if (error.message.includes('language')) {
      errorMsg += 'Language model failed to load. Please check your internet connection and try again.';
    } else if (error.message.includes('network')) {
      errorMsg += 'Network error. Please check your connection and try again.';
    } else {
      errorMsg += 'Try: checking image quality, using clearer photos, or ensuring correct page orientation.';
    }

    setOcrStatus('OCR error. Retrying with English only...');

    try {
      const worker2 = createWorker();
      await worker2.load();
      await worker2.loadLanguage('eng');
      await worker2.initialize('eng');

      let extracted = '';
      for (const preview of studentAnswerPreviews) {
        const preprocessed = await preprocessImage(preview.url);
        const { data } = await worker2.recognize(preprocessed);
        extracted += `${data.text.trim()}\n`;
      }

      await worker2.terminate();

      if (extracted.trim()) {
        return {
          success: true,
          extractedText: extracted.trim(),
          message: 'Fallback OCR (English only) succeeded. Review the text carefully.'
        };
      }
    } catch (fallbackError) {
      console.error('Fallback OCR also failed:', fallbackError);
    }

    return {
      success: false,
      message: 'Both OCR attempts failed. Please ensure images are clear and readable.'
    };
  }
};