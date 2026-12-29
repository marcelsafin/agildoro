import React from 'react';
import { MiniTimerProps } from '../types';

export const MiniTimer: React.FC<MiniTimerProps> = ({ timeLeft, mode, isActive, onClick }) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <button
      onClick={onClick}
      className="fixed top-4 right-4 sm:top-6 sm:right-8 z-50 flex items-center space-x-4 px-5 py-2.5 rounded-full border border-border-control bg-surface-canvas/90 backdrop-blur-xl transition-all duration-500 hover:border-border-focus hover:bg-surface-card group active:scale-95 cursor-pointer"
    >
      <div
        className={`w-2 h-2 rounded-full transition-all duration-500 ${isActive ? 'animate-pulse' : ''} ${mode === 'work' ? 'bg-accent-focus' : 'bg-accent-rest'}`}
      />
      <span className="font-light text-base tabular-nums text-text-primary tracking-tight">
        {formatTime(timeLeft)}
      </span>
      <span className="text-[10px] font-bold uppercase tracking-[0.3em] text-text-muted group-hover:text-text-primary transition-colors">
        {mode === 'work' ? 'Focus' : 'Break'}
      </span>
    </button>
  );
};
