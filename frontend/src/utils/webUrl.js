import { toLinkUrl } from './toLinkUrl';

// The address of a website typed by the user, or null if it isn't one. Adds https:// when it's
// missing. Without a username: https://bank.com@evil.com goes to evil.com.
export function toWebUrl(address) {
  const url = toLinkUrl(address);
  if (!url) return null;
  const { protocol, hostname, username, password } = new URL(url);
  if (!/^https?:$/.test(protocol) || !hostname.includes('.') || username || password) return null;
  return url;
}

// "https://www.example.com/shop" => "example.com"
export const getDomain = (url) => new URL(url).hostname.replace(/^www\./, '');
