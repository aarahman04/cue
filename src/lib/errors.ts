/** Everything that can go wrong, with the only wording a user ever sees. */
export const ERRORS = {
  invalid_request: [400, "Check the brief and try again."],
  too_large: [413, "That brief is too long. Shorten it and try again."],
  blocked: [422, "The AI provider declined this brief. Reword it and try again."],
  rate_limited: [429, "Too many requests right now. Wait a minute, then try again."],
  invalid_output: [502, "The AI returned an incomplete kit. Try again."],
  provider_error: [502, "The AI provider is having trouble. Try again shortly."],
  misconfigured: [503, "Live AI isn't set up on this server. Open a sample instead, or check the API key and model."],
  quota_reached: [503, "This app has used up its AI credit for now. Open a sample instead, or try again later."],
  timeout: [504, "The AI took too long to answer. Try again."],
} as const satisfies Record<string, readonly [status: number, message: string]>;

export type ErrorCode = keyof typeof ERRORS;

export class CueError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}
