// Field rules for the auth forms, matching what the backend accepts.
// Each returns an error message, or undefined if the value is fine.

const USERNAME_PATTERN = /^[\w.@+-]+$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD_LENGTH = 8;

export const required = (label) => (value) =>
  value.trim() ? undefined : `Enter your ${label.toLowerCase()}`;

// Django's default username rules
export function username(value) {
  const name = value.trim();
  if (!name) return 'Choose a username';
  if (name.length > 150) return 'Use 150 characters or fewer';
  if (!USERNAME_PATTERN.test(name)) return 'Use only letters, numbers and @ . + - _';
  return undefined;
}

export function email(value) {
  const address = value.trim();
  if (!address) return 'Enter your email address';
  if (!EMAIL_PATTERN.test(address)) return 'Enter a valid email address, like name@example.com';
  return undefined;
}

// The simple parts of Django's password validators. The server also rejects common
// passwords and ones too similar to the username or email.
export function newPassword(value) {
  if (!value) return 'Choose a password';
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `Use at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (/^\d+$/.test(value)) return "Don't use only numbers";
  return undefined;
}

// For "Confirm password": compares with the field named `otherField`
export const matches = (otherField) => (value, form) => {
  if (!value) return 'Enter the password again';
  return value === form.get(otherField) ? undefined : 'Passwords do not match';
};

export const maxLength = (limit) => (value) =>
  value.length > limit ? `Use ${limit} characters or fewer` : undefined;
