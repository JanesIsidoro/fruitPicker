import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  DEFAULT_ROUND_DURATION_MS,
  DEFAULT_TOTAL_ROUNDS,
  EVENTS,
  MAX_ROUNDS,
  ROUND_DURATION_OPTIONS_MS,
} from '@fruitpicker/shared';
import { unlockAudio } from '../audio/soundEngine';
import { formatRoundDuration } from '../lib/formatRoundDuration';
import { socket } from '../socket';

export function HomePage() {
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [totalRounds, setTotalRounds] = useState(DEFAULT_TOTAL_ROUNDS);
  const [roundDurationMs, setRoundDurationMs] = useState(DEFAULT_ROUND_DURATION_MS);

  const handleStartSession = () => {
    unlockAudio();
    setCreating(true);
    socket.connect();
    socket.emit(EVENTS.HOST_CREATE_SESSION, { totalRounds, roundDurationMs }, (res) => {
      navigate(`/host/${res.sessionId}`, { state: { hostIp: res.hostIp } });
    });
  };

  return (
    <div className="home-page">
      <h1>🍉 Fruit Picker</h1>
      <p>Start a new game session, then have players scan the QR code to join.</p>

      <div className="home-page-settings">
        <label>
          Rounds
          <select value={totalRounds} onChange={(e) => setTotalRounds(Number(e.target.value))}>
            {Array.from({ length: MAX_ROUNDS }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>

        <label>
          Round length
          <select value={roundDurationMs} onChange={(e) => setRoundDurationMs(Number(e.target.value))}>
            {ROUND_DURATION_OPTIONS_MS.map((ms) => (
              <option key={ms} value={ms}>
                {formatRoundDuration(ms)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <button className="home-page-start" onClick={handleStartSession} disabled={creating}>
        {creating ? 'Starting…' : 'Start New Game Session'}
      </button>
    </div>
  );
}
