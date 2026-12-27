/** Everything that can go wrong, with the only wording a user ever sees. */
export const ERRORS = {
  invalid_request: [400, "Check the brief and try again."],
  too_large: [413, "That brief is too long. Shorten it and try again."],
  rate_limited: [429, "Too many requests right now. Wait a minute, then try again."],
  invalid_output: [502, "The AI's answer came back incomplete. Try again."],
  provider_error: [502, "The AI model is having trouble. Try again shortly."],
  misconfigured: [503, "No AI model is connected. If Cue is running on your computer, start Ollama and try again. Otherwise, open an example."],
  quota_reached: [503, "This app has used up its AI allowance for now. Open an example instead, or try again later."],
  timeout: [504, "The AI took too long to answer. Try again."],
} as const satisfies Record<string, readonly [status: number, message: string]>;

export type ErrorCode = keyof typeof ERRORS;

export class CueError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}
