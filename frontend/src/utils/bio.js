export const BIO_MAX_LENGTH = 160;

const escapeHtml = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Bios are HTML from the editor, which always starts with a paragraph. Bios saved before
// the editor was added are plain text: turns those into HTML, one paragraph per line.
export function bioToHtml(bio) {
  if (!bio || /^<p[\s>]/.test(bio)) return bio;
  return bio
    .split(/\r?\n/)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('');
}

// Characters in a bio: its text, with each line break as one. The backend counts the
// same way (get_text_length in users/serializers.py).
export function getBioLength(html) {
  const withLineBreaks = html.replace(/<br\s*\/?>|<\/p>(?=<p[\s>])/g, '\n');
  return new DOMParser().parseFromString(withLineBreaks, 'text/html').body.textContent.length;
}
