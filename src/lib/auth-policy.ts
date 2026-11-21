export const AUTH_MODE = "email-password" as const;
export const AUTH_PASSWORD_MIN_LENGTH = 8;
export const AUTH_USERNAME_ENABLED = false;

export const AUTH_COPY = {
  identity: "Use your email to sign in. We are not asking for a separate username at launch.",
  password: `Use at least ${AUTH_PASSWORD_MIN_LENGTH} characters.`,
  passwordPlaceholder: `At least ${AUTH_PASSWORD_MIN_LENGTH} characters`,
} as const;
