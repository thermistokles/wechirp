import DOMPurify from 'dompurify';

// Only the markup that the Tiptap editor (StarterKit) produces
const ALLOWED_TAGS = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'code',
  'pre',
  'blockquote',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'hr',
  'a',
];
const ALLOWED_ATTR = ['href', 'target', 'rel', 'start'];

// Links open in a new tab, without giving that page access to this one
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    node.setAttribute('target', '_blank');
    node.setAttribute('rel', 'noopener noreferrer nofollow');
  }
});

// Post, comment and bio content is HTML written by users: always sanitize it before rendering
export const sanitizeHtml = (html) => DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR });
