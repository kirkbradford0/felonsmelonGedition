const DISABLED_VALUES = new Set(["0", "false", "off", "disabled", "paused"]);

export function isFMWallMessagingEnabled(): boolean {
  const rawValue =
    process.env.NEXT_PUBLIC_FM_WALL_MESSAGING_ENABLED ??
    process.env.FM_WALL_MESSAGING_ENABLED;

  if (!rawValue) {
    return true;
  }

  return !DISABLED_VALUES.has(rawValue.trim().toLowerCase());
}
