// The tabs on the home page. The open one is in the address (?feed=following), so it
// survives a reload; without it, it's the first.
export const FEEDS = [
  { name: 'for-you', label: 'For you' },
  { name: 'following', label: 'Following' },
];

// searchParams: a URLSearchParams
export function getFeedName(searchParams) {
  const name = searchParams.get('feed');
  return FEEDS.some((feed) => feed.name === name) ? name : FEEDS[0].name;
}
