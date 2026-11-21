export function detectIntent(input: string) {
  const text = input.toLowerCase();

  if (
    text.includes("don't want") ||
    text.includes("dont want") ||
    text.includes("can't") ||
    text.includes("cant") ||
    text.includes("tired") ||
    text.includes("fuck this")
  ) {
    return "resistance";
  }

  if (
    text.includes("now") ||
    text.includes("today") ||
    text.includes("deadline") ||
    text.includes("asap")
  ) {
    return "urgency";
  }

  if (
    text.includes("relapse") ||
    text.includes("using") ||
    text.includes("cops") ||
    text.includes("court")
  ) {
    return "risk";
  }

  return "neutral";
}
