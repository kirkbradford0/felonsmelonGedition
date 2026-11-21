export const FM_ONBOARDING_REMINDER_DAYS = [1, 3, 5, 7, 10] as const;
export const FM_ONBOARDING_REMINDER_WINDOW_DAYS = 10;
export type FMOnboardingReminderDay = (typeof FM_ONBOARDING_REMINDER_DAYS)[number];

const DAY_MS = 24 * 60 * 60 * 1000;

export function getEnrollmentDayNumber(enrolledAt: string | Date, now = new Date()) {
  const start = typeof enrolledAt === "string" ? new Date(enrolledAt) : enrolledAt;
  const elapsed = now.getTime() - start.getTime();

  if (elapsed < 0) {
    return 0;
  }

  return Math.floor(elapsed / DAY_MS) + 1;
}

export function getNextReminderDay(
  enrolledAt: string | Date,
  lastEmailDay: number,
  now = new Date(),
): FMOnboardingReminderDay | null {
  const currentDay = getEnrollmentDayNumber(enrolledAt, now);

  if (currentDay > FM_ONBOARDING_REMINDER_WINDOW_DAYS) {
    return null;
  }

  for (const day of FM_ONBOARDING_REMINDER_DAYS) {
    if (currentDay >= day && lastEmailDay < day) {
      return day;
    }
  }

  return null;
}

export function isWithinReminderWindow(enrolledAt: string | Date, now = new Date()) {
  return getEnrollmentDayNumber(enrolledAt, now) <= FM_ONBOARDING_REMINDER_WINDOW_DAYS;
}