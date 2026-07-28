import type { PlayerView } from '@fruitpicker/shared';
import { Leaderboard } from '../shared/Leaderboard';

interface RoundEndScreenProps {
  currentRound: number;
  totalRounds: number;
  players: PlayerView[];
  onNextRound: () => void;
}

export function RoundEndScreen({ currentRound, totalRounds, players, onNextRound }: RoundEndScreenProps) {
  return (
    <div className="round-end-screen">
      <h1>Round {currentRound} complete!</h1>
      <Leaderboard players={players} />
      <button className="round-end-next" onClick={onNextRound}>
        Start Round {currentRound + 1} of {totalRounds}
      </button>
    </div>
  );
}
