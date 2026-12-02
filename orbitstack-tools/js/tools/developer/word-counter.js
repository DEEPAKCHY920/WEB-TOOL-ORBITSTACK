/**
 * Orbitstack Tools - Word Counter & Text Utilities
 * Real-time analysis: Words, characters, reading time, sentences, paragraphs, and case conversions.
 */

document.addEventListener('DOMContentLoaded', () => {
  const textInput = document.getElementById('textInput');
  const statWords = document.getElementById('statWords');
  const statChars = document.getElementById('statChars');
  const statCharsNoSpaces = document.getElementById('statCharsNoSpaces');
  const statSentences = document.getElementById('statSentences');
  const statParagraphs = document.getElementById('statParagraphs');
  const statReadingTime = document.getElementById('statReadingTime');

  const btnUppercase = document.getElementById('btnUppercase');
  const btnLowercase = document.getElementById('btnLowercase');
  const btnTitleCase = document.getElementById('btnTitleCase');
  const btnSentenceCase = document.getElementById('btnSentenceCase');
  const btnSlugify = document.getElementById('btnSlugify');
  const btnClearText = document.getElementById('btnClearText');
  const btnCopyText = document.getElementById('btnCopyText');

  function analyzeText() {
    if (!textInput) return;
    const text = textInput.value;

    // Characters
    const chars = text.length;
    const charsNoSpaces = text.replace(/\s+/g, '').length;

    // Words
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;

    // Sentences
    const sentences = trimmed ? (trimmed.match(/[.!?]+(\s|$)/g) || []).length : 0;

    // Paragraphs
    const paragraphs = trimmed ? trimmed.split(/\n+/).filter(p => p.trim().length > 0).length : 0;

    // Reading time (average 200 words per minute)
    const readingMinutes = Math.ceil(words / 200);

    if (statWords) statWords.textContent = words.toLocaleString();
    if (statChars) statChars.textContent = chars.toLocaleString();
    if (statCharsNoSpaces) statCharsNoSpaces.textContent = charsNoSpaces.toLocaleString();
    if (statSentences) statSentences.textContent = sentences.toLocaleString();
    if (statParagraphs) statParagraphs.textContent = paragraphs.toLocaleString();
    if (statReadingTime) statReadingTime.textContent = `${readingMinutes} min`;
  }

  if (textInput) {
    textInput.addEventListener('input', analyzeText);
  }

  // Case conversions
  if (btnUppercase) {
    btnUppercase.addEventListener('click', () => {
      textInput.value = textInput.value.toUpperCase();
      analyzeText();
    });
  }

  if (btnLowercase) {
    btnLowercase.addEventListener('click', () => {
      textInput.value = textInput.value.toLowerCase();
      analyzeText();
    });
  }

  if (btnTitleCase) {
    btnTitleCase.addEventListener('click', () => {
      textInput.value = textInput.value.toLowerCase().replace(/\b\w/g, s => s.toUpperCase());
      analyzeText();
    });
  }

  if (btnSentenceCase) {
    btnSentenceCase.addEventListener('click', () => {
      textInput.value = textInput.value.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g, c => c.toUpperCase());
      analyzeText();
    });
  }

  if (btnSlugify) {
    btnSlugify.addEventListener('click', () => {
      textInput.value = textInput.value
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-')
        .replace(/^-+|-+$/g, '');
      analyzeText();
    });
  }

  if (btnClearText) {
    btnClearText.addEventListener('click', () => {
      textInput.value = '';
      analyzeText();
      showToast('Text cleared.', 'info');
    });
  }

  if (btnCopyText) {
    btnCopyText.addEventListener('click', () => {
      if (textInput.value) {
        navigator.clipboard.writeText(textInput.value).then(() => {
          showToast('Copied to clipboard!', 'success');
        });
      }
    });
  }

  analyzeText();
});
