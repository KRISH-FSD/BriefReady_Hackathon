const messages = new Map([
  ["AI_REQUEST", "Gemini rejected the review format. Check the backend configuration."],
  ["AI_ACCESS", "Gemini denied access. Check the server API key and permissions."],
  ["AI_MODEL", "The configured Gemini model is unavailable. Check the model name."],
  ["AI_LIMIT", "Gemini usage limit reached. Check your quota or try later."],
  ["RATE_LIMIT", "Too many requests. Wait before trying again."],
  ["INVALID_OUTPUT", "Gemini returned an invalid review. Try again later."],
  ["TIMEOUT", "Gemini took too long. Try a shorter request."],
  ["UNAVAILABLE", "The server could not reach Gemini. Check connectivity or try later."],
  ["TOO_LARGE", "The request is too large. Shorten it and try again."],
]);

export class ReviewError extends Error {}

export function invalidReviewError() {
  return new ReviewError(messages.get("INVALID_OUTPUT")!);
}

export async function checkReview(response: Response, runId: string) {
  if (response.ok) return;
  const data = await response.json().catch(() => null);
  const message = data?.version === 1 && data.ok === false &&
    (data.runId === runId || data.runId === null) && messages.get(data.code);
  throw new ReviewError(message || "AI review failed. Check the backend and try again.");
}

export function reviewMessage(error: unknown) {
  return error instanceof ReviewError ? error.message : "Could not complete AI review. Check your connection or try again.";
}
