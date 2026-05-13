export const handleStudentAnswerUpload = (event) => {
  const files = Array.from(event.target.files || []);
  const previews = files.map((file) => ({
    name: file.name,
    url: URL.createObjectURL(file),
  }));
  return previews;
};

export const handleAnswerKeyUpload = (event, setCorrectAnswer, setAnswerKeyFileName) => {
  const file = event.target.files?.[0];
  if (!file) {
    setAnswerKeyFileName('');
    return;
  }

  setAnswerKeyFileName(file.name);

  if (file.type === 'text/plain') {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCorrectAnswer(reader.result);
      }
    };
    reader.readAsText(file);
  }
};