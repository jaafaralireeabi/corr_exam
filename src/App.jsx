import { useCorrectionApp } from './hooks/useCorrectionApp';

function App() {
  const {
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
    handleCorrect,
    handleAddEntry,
    handleExtractText,
    onStudentAnswerUpload,
    onAnswerKeyUpload,
    clearImagePreviews,
  } = useCorrectionApp();

  return (
    <div className="app-container">
      <header>
        <h1>Correction App</h1>
        <p>
          Attach student answer sheets as images and attach the answer key as a file.
          You can still enter text answers manually if needed.
        </p>
      </header>

      <section className="panel">
        <div className="field-group">
          <label htmlFor="tableTitle">Table name</label>
          <input
            id="tableTitle"
            value={tableTitle}
            onChange={(event) => setTableTitle(event.target.value)}
            placeholder="Enter table name"
          />
        </div>

        <div className="field-group">
          <label htmlFor="studentName">Student name</label>
          <input
            id="studentName"
            value={studentName}
            onChange={(event) => setStudentName(event.target.value)}
            placeholder="Enter student name"
          />
        </div>

        <div className="row">
          <div className="field-group">
            <label htmlFor="correctAnswer">Correct answer</label>
            <textarea
              id="correctAnswer"
              value={correctAnswer}
              onChange={(event) => setCorrectAnswer(event.target.value)}
              placeholder="Enter the correct answer text here"
            />
          </div>

          <div className="field-group">
            <label htmlFor="answerKeyFile">Answer key file</label>
            <input
              id="answerKeyFile"
              type="file"
              accept=".txt,.pdf,.doc,.docx"
              onChange={onAnswerKeyUpload}
            />
            {answerKeyFileName && <small>Attached: {answerKeyFileName}</small>}
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={useGemini}
                onChange={(event) => setUseGemini(event.target.checked)}
              />
              Use Gemini for grading accuracy
            </label>
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="studentAnswer">Student answer</label>
          <textarea
            id="studentAnswer"
            value={studentAnswer}
            onChange={(event) => setStudentAnswer(event.target.value)}
            placeholder="Enter the student's answer here"
          />
        </div>

        <div className="row">
          <div className="field-group small">
            <label htmlFor="maxMark">Max mark</label>
            <input
              id="maxMark"
              type="number"
              min="0"
              value={maxMark}
              onChange={(event) => setMaxMark(event.target.value)}
            />
          </div>

          <div className="field-group small">
            <label htmlFor="studentAnswerImages">Student answer sheets</label>
            <input
              id="questionImages"
              type="file"
              accept="image/*"
              multiple
              onChange={onStudentAnswerUpload}
            />
          </div>
        </div>

        <div className="button-row">
          <button type="button" onClick={handleCorrect} className="primary">
            Correct Answer
          </button>
          <button
            type="button"
            onClick={handleExtractText}
            disabled={isExtracting || studentAnswerPreviews.length === 0}
          >
            {isExtracting ? `Extracting (${ocrProgress}%)` : 'Extract from images'}
          </button>
          <button type="button" onClick={handleAddEntry} disabled={!studentName.trim()}>
            Add to {tableTitle || 'table'}
          </button>
          <button type="button" onClick={clearImagePreviews}>Clear answer sheets</button>
        </div>

        <div className="status-panel">
          <strong>Computed mark:</strong> {mark}
          <p>{feedback}</p>
          {geminiRationale && <p className="gemini-rationale">{geminiRationale}</p>}
        </div>
      </section>

      {studentAnswerPreviews.length > 0 && (
        <section className="panel">
          <h2>Student Answer Sheets</h2>
          <p>Uploaded files can be reviewed together before adding the entry.</p>
          {ocrStatus && <p className="ocr-status">{ocrStatus}</p>}
          <div className="preview-grid">
            {studentAnswerPreviews.map((preview) => (
              <div key={preview.url} className="preview-card">
                <img src={preview.url} alt={preview.name} />
                <span>{preview.name}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="panel">
        <h2>{tableTitle}</h2>
        {entries.length === 0 ? (
          <p>No entries yet. Add a student and mark to build the table.</p>
        ) : (
          <div className="table-responsive">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Answer</th>
                  <th>Mark</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{entry.name}</td>
                    <td>{entry.answer}</td>
                    <td>{entry.mark}</td>
                    <td>{entry.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default App;