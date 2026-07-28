import { useState } from 'react';
import { isMuted, toggleMute, unlockAudio } from '../../audio/soundEngine';

export function MuteToggle() {
  const [muted, setMuted] = useState(isMuted());

  const handleClick = () => {
    unlockAudio();
    setMuted(toggleMute());
  };

  return (
    <button
      className="mute-toggle"
      onClick={handleClick}
      aria-label={muted ? 'Unmute sound' : 'Mute sound'}
      aria-pressed={muted}
    >
      {muted ? '🔇' : '🔊'}
    </button>
  );
}
