export function formatRoundDuration(ms: number): string {
  if (ms % 60_000 === 0) {
    const minutes = ms / 60_000;
    return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  }
  if (ms % 1000 === 0 && ms < 60_000) {
    return `${ms / 1000} seconds`;
  }
  return `${(ms / 60_000).toFixed(1)} minutes`;
}
