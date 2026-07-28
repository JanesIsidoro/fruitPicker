import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { EVENTS, type JoinFailureReason } from '@fruitpicker/shared';
import { NicknameForm } from '../components/player/NicknameForm';
import { socket } from '../socket';

const REASON_MESSAGES: Record<JoinFailureReason, string> = {
  SESSION_NOT_FOUND: 'This game session was not found. Ask the host for a fresh QR code.',
  GAME_ALREADY_STARTED: 'This game has already started — wait for the next one!',
  SESSION_FULL: 'This session is full.',
  DUPLICATE_NICKNAME: 'That nickname is already taken — try another.',
  INVALID_NICKNAME: 'Please enter a nickname (up to 20 characters).',
};

function playerIdKey(sessionId: string) {
  return `fruitpicker:${sessionId}:playerId`;
}

export function JoinPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    socket.connect();
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    const existingPlayerId = localStorage.getItem(playerIdKey(sessionId));
    if (!existingPlayerId) return;
    socket.emit(EVENTS.PLAYER_JOIN, { sessionId, nickname: '', existingPlayerId }, (res) => {
      if (res.ok) navigate(`/play/${sessionId}`, { replace: true });
    });
  }, [sessionId, navigate]);

  if (!sessionId) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    socket.emit(EVENTS.PLAYER_JOIN, { sessionId, nickname }, (res) => {
      setSubmitting(false);
      if (res.ok) {
        localStorage.setItem(playerIdKey(sessionId), res.playerId);
        navigate(`/play/${sessionId}`);
      } else {
        setError(REASON_MESSAGES[res.reason]);
      }
    });
  };

  return (
    <div className="join-page">
      <h1>🍓 Join Fruit Picker</h1>
      <NicknameForm
        value={nickname}
        onChange={setNickname}
        onSubmit={handleSubmit}
        submitting={submitting}
        error={error}
      />
    </div>
  );
}
