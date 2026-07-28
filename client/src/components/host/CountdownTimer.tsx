interface CountdownTimerProps {
  remainingMs: number | null;
}

export function CountdownTimer({ remainingMs }: CountdownTimerProps) {
  const totalSeconds = Math.ceil((remainingMs ?? 0) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const label = `${minutes}:${seconds.toString().padStart(2, '0')}`;
  const urgent = totalSeconds <= 10;

  return <div className={'countdown-timer' + (urgent ? ' countdown-timer--urgent' : '')}>{label}</div>;
}
