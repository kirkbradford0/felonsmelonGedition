export function generatePlan(focus: string): string[] {
  const cleanFocus = focus.trim() || "your main obstacle";

  return [
    `Make one direct move on ${cleanFocus} in the next 24 hours.`,
    `Remove one blocker tied to ${cleanFocus} before tomorrow night.`,
    `Repeat one useful action for ${cleanFocus} again within 72 hours.`,
  ];
}
