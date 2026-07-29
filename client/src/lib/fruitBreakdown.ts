export function fruitBreakdown(fruitCounts: Record<string, number>): string {
  return Object.entries(fruitCounts)
    .filter(([, count]) => count > 0)
    .map(([emoji, count]) => `${emoji}×${count}`)
    .join(' ');
}
