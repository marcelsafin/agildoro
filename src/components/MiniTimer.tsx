import React from 'react';
import { MiniTimerProps } from '../types';

export const MiniTimer: React.FC<MiniTimerProps> = ({
  timeLeft,
  mode,
  isActive,
  taskTitle,
  cycleComplete = false,
  onClick,
  onToggleTimer,
}) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const statusLabel = cycleComplete
    ? 'Done'
    : !isActive
      ? 'Paused'
      : mode === 'work'
        ? 'Focusing'
        : 'Break';
  const dotClass = cycleComplete
    ? 'bg-emerald-400'
    : !isActive
      ? 'bg-amber-400/80'
      : mode === 'work'
        ? 'bg-blue-400 animate-pulse'
        : 'bg-emerald-400 animate-pulse';
  const statusTextClass = cycleComplete
    ? 'text-emerald-400'
    : !isActive
      ? 'text-zinc-400'
      : mode === 'work'
        ? 'text-blue-400'
        : 'text-emerald-400';

  return (
    <div
      className={`fixed top-4 right-4 sm:top-6 sm:right-6 z-40 flex items-center gap-2 sm:gap-3 rounded-full bg-zinc-900/85 backdrop-blur-md border border-zinc-800/90 pl-3.5 ${cycleComplete ? 'pr-3.5' : 'pr-1.5'} py-1.5 shadow-lg max-w-[calc(100vw-2rem)] transition-colors hover:border-zinc-700`}
      data-testid="mini-timer"
    >
      <button
        type="button"
        onClick={onClick}
        title={cycleComplete ? 'Review completed cycle' : 'Return to Focus Timer'}
        className="flex items-center gap-2.5 sm:gap-3 min-w-0 text-left cursor-pointer group"
      >
        <span aria-hidden="true" className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
        <span className="font-mono tabular-nums text-sm font-medium text-white shrink-0">
          {formatTime(timeLeft)}
        </span>
        <span
          className={`text-[10px] font-semibold uppercase tracking-wider shrink-0 ${statusTextClass}`}
        >
          {statusLabel}
        </span>
        <span aria-hidden="true" className="h-3.5 w-px bg-zinc-800 shrink-0" />
        <span className="text-xs text-zinc-300 group-hover:text-white transition-colors truncate max-w-[100px] sm:max-w-[165px]">
          {taskTitle}
        </span>
      </button>

      {!cycleComplete && (
        <button
          type="button"
          onClick={onToggleTimer}
          aria-label={isActive ? 'Pause timer' : 'Resume timer'}
          title={isActive ? 'Pause timer' : 'Resume timer'}
          className="w-7 h-7 rounded-full bg-blue-500/20 hover:bg-blue-500/30 text-blue-400 border border-blue-500/30 flex items-center justify-center transition-colors shrink-0 cursor-pointer active:scale-95"
        >
          {isActive ? (
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
            </svg>
          ) : (
            <svg
              className="w-3.5 h-3.5 translate-x-[0.5px]"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M8 5.14v14l11-7-11-7z" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
};
