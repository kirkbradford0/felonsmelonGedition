export function getActionWeight(action: string) {
  const text = action.toLowerCase();

  if (text.includes("attend") || text.includes("meeting")) {
    return 0.12;
  }

  if (text.includes("job") || text.includes("work")) {
    return 0.1;
  }

  if (text.includes("court") || text.includes("legal")) {
    return 0.12;
  }

  if (text.includes("test")) {
    return 0.15;
  }

  if (text.includes("call") || text.includes("schedule")) {
    return 0.08;
  }

  if (text.includes("plan")) {
    return 0.07;
  }

  return 0.05;
}
