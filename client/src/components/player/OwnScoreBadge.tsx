import { fruitBreakdown } from '../../lib/fruitBreakdown';

interface OwnScoreBadgeProps {
  nickname: string;
  score: number;
  fruitCounts: Record<string, number>;
}

export function OwnScoreBadge({ nickname, score, fruitCounts }: OwnScoreBadgeProps) {
  const breakdown = fruitBreakdown(fruitCounts);
  return (
    <div className="own-score-badge">
      <span className="own-score-badge-nickname">{nickname}</span>
      <span className="own-score-badge-score">{score}</span>
      {breakdown && <span className="own-score-badge-breakdown">{breakdown}</span>}
    </div>
  );
}
