export type PasswordStrength = 'empty' | 'weak' | 'medium' | 'strong';

const MAX_SCORE = 4;

const scorePassword = (password: string) =>
  [
    password.length >= 8,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^\da-zA-Z]/.test(password),
  ].filter(Boolean).length;

/** A rough hint only; Firebase decides what it accepts. */
export const ratePassword = (password: string): { strength: PasswordStrength; percent: number } => {
  if (!password) return { strength: 'empty', percent: 0 };

  const score = scorePassword(password);
  const percent = (score / MAX_SCORE) * 100;

  if (score <= 1) return { strength: 'weak', percent };
  if (score <= 3) return { strength: 'medium', percent };
  return { strength: 'strong', percent };
};

export const STRENGTH_LABELS: Record<PasswordStrength, string> = {
  empty: 'Zadej nové heslo',
  weak: 'Slabé',
  medium: 'Střední',
  strong: 'Silné',
};
