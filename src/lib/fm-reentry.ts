type HistoryPoint = {
  timestamp: number;
};

export function getReentryMessage(history: HistoryPoint[]) {
  if (!history.length) {
    return null;
  }

  const last = history[history.length - 1];
  const gap = Date.now() - last.timestamp;
  const days = gap / (1000 * 60 * 60 * 24);

  if (days > 3) {
    return "Welcome back. Let's reset your direction.";
  }

  if (days > 1) {
    return "Let's pick up where you left off.";
  }

  return null;
}
