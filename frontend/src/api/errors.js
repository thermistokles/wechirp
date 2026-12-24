// Turns an Axios error into one readable message.
// DRF sends {detail: "..."}, {error: "..."} or {field: ["..."]}.
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  // The request was sent but no response came back
  if (error?.request && !error.response) {
    return "Can't reach the server. Check your connection and try again.";
  }

  const data = error?.response?.data;
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string') return data.detail;
    if (typeof data.error === 'string') return data.error;
    const first = Object.values(data).flat()[0];
    if (typeof first === 'string') return first;
  }
  return fallback;
}

// DRF validation errors by field, e.g. { username: "A user with that username already exists." }
// Several messages for one field are joined into one string.
export function getFieldErrors(error) {
  const data = error?.response?.data;
  if (!data || typeof data !== 'object') return {};

  return Object.fromEntries(
    Object.entries(data)
      .map(([field, messages]) => [
        field,
        [messages]
          .flat()
          .filter((message) => typeof message === 'string')
          .join(' '),
      ])
      .filter(([, message]) => message),
  );
}
