// Turns an Axios error into one readable message.
// DRF sends {detail: "..."}, {error: "..."} or {field: ["..."]}.
export function getErrorMessage(error, fallback = 'Something went wrong') {
  const data = error?.response?.data;

  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string') return data.detail;
    if (typeof data.error === 'string') return data.error;
    const first = Object.values(data).flat()[0];
    if (typeof first === 'string') return first;
  }
  return error?.message || fallback;
}
