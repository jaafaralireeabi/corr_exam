# React Correction App

A React application built with Vite for correcting student answers and tracking marks.

## Features

- Upload multiple student answer sheet images at once
- Extract answer text automatically from uploaded images using OCR (Arabic + English)
- Attach the answer key as a file
- Use Gemini to score answers for better grading accuracy
- Enter the correct answer and/or manual student answer text
- Calculate an estimated mark automatically
- Add student name and score to a table with a custom title

## Available scripts

- `npm install` - install dependencies
- `npm run dev` - start the development server
- `npm run build` - build the production bundle
- `npm run preview` - preview the production build
- `npm run server` - start the local Gemini proxy server
- `npm start` - start the local Gemini proxy server

## Gemini integration

To enable Gemini scoring, create a `.env` file in the project root with:

```env
GEMINI_API_KEY=Bearer YOUR_API_KEY_OR_BEARER_TOKEN
GEMINI_API_URL=https://generativelanguage.googleapis.com/v1beta2/models/gemini-1.5:generateText
```

Then run the backend proxy with:

```bash
npm run server
```

In another terminal, run the React dev server:

```bash
npm run dev
```

If using a production build, run:

```bash
npm run build
npm run server
```

## Usage

1. Run `npm install`.
2. Run `npm run dev`.
3. Open the app in the browser.
4. Enter a table name and student name.
5. Enter the correct answer text or attach an answer key file.
6. Attach one or more student answer sheet images.
7. Click `Correct Answer` to compute a mark or `Add to [table]` to save the entry.
