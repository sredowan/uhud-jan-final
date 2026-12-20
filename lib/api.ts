/** Calls our own server and turns every failure into a sentence that can be shown on screen. */
export const api = async <T>(path: string, method = 'GET', body?: unknown): Promise<T> => {
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined || isForm ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('No connection to the website. Check your internet and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `Something went wrong (${res.status}). Try again.`);
  return data as T;
};
