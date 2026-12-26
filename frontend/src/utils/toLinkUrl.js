// The link target for an address typed by the user, or null if it can't be one.
// Adds https:// when it's missing. Only web and email links are allowed.
export function toLinkUrl(address) {
  const typed = address.trim();
  if (!typed || /\s/.test(typed)) return null;
  const url = /^(https?:\/\/|mailto:)/i.test(typed) ? typed : `https://${typed}`;
  return URL.canParse(url) ? url : null;
}
