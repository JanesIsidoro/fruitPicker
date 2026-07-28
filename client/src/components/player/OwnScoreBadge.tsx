interface OwnScoreBadgeProps {
  nickname: string;
  score: number;
}

export function OwnScoreBadge({ nickname, score }: OwnScoreBadgeProps) {
  return (
    <div className="own-score-badge">
      <span className="own-score-badge-nickname">{nickname}</span>
      <span className="own-score-badge-score">{score}</span>
    </div>
  );
}
