import React from 'react';
import { TimerViewProps } from '../types';

export const TimerView: React.FC<TimerViewProps> = ({
  activeTask,
  timeLeft,
  isActive,
  mode,
  totalDuration,
  onToggleTimer,
  onToggleSubtask,
  onClearActiveTask,
  onClose,
}) => {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const radius = 45;
  const circumference = 2 * Math.PI * radius;
  // Prevent division by zero if totalDuration is somehow 0
  const validDuration = totalDuration || 1;
  const progress = (validDuration - timeLeft) / validDuration;
  const offset = circumference - progress * circumference;

  return (
    <div className="min-h-screen w-full relative flex flex-col pb-20 md:pb-0">
      {/* Top Navigation Bar */}
      <div className="min-h-[77px] py-3 flex-shrink-0 flex items-center px-4 sm:px-8 relative">
        <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center min-w-0">
            <div
              className={`flex flex-col min-w-0 transition-opacity duration-300 ${activeTask ? 'opacity-100' : 'opacity-0'}`}
            >
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted mb-0.5">
                Current Task
              </span>
              <span className="text-xs font-semibold text-accent-focus break-words">
                {activeTask?.title || 'None'}
              </span>
            </div>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="p-2 -mr-2 flex-shrink-0 text-text-muted hover:text-text-primary transition-all hover:rotate-90 duration-500"
              title="Back to board"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:flex-row w-full max-w-6xl mx-auto px-4 sm:px-8 gap-8 lg:gap-0 relative">
        {/* Left Side (Desktop) / Stacked Section Below Timer (< 1024px): Subtask List */}
        <div
          className={`order-2 lg:order-1 flex flex-col w-full lg:w-64 pt-6 lg:pt-8 pb-6 lg:pb-12 border-t border-border-control lg:border-t-0 flex-shrink-0 transition-all duration-700 ${activeTask ? 'opacity-100' : 'hidden lg:flex lg:opacity-0 pointer-events-none'}`}
        >
          <div className="flex items-center space-x-2 mb-6">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-text-muted">
              Checklist
            </span>
          </div>

          <div className="relative space-y-4 lg:overflow-y-auto custom-scrollbar-subtle pb-4 pr-2">
            {activeTask?.subtasks.map((st) => (
              <button
                key={st.id}
                onClick={() =>
                  onToggleSubtask && activeTask && onToggleSubtask(activeTask.id, st.id)
                }
                className="group flex items-center gap-4 text-left w-full relative"
              >
                <div
                  className={`w-2.5 h-2.5 rounded-full border transition-all flex-shrink-0 ${st.completed ? 'bg-accent-focus border-accent-focus' : 'bg-surface-elevated border-border-control group-hover:border-border-focus'}`}
                />
                <span
                  className={`text-xs font-medium break-words min-w-0 transition-all duration-300 ${st.completed ? 'text-text-muted line-through' : 'text-text-secondary group-hover:text-text-primary'}`}
                >
                  {st.title}
                </span>
              </button>
            ))}
            {activeTask && (!activeTask.subtasks || activeTask.subtasks.length === 0) && (
              <p className="text-xs text-text-muted italic">No subtasks defined</p>
            )}
          </div>
        </div>

        {/* Center: Hero Timer Display */}
        <div className="order-1 lg:order-2 flex-1 flex flex-col items-center justify-center relative py-4">
          <div className="relative w-full max-w-80 aspect-square flex items-center justify-center mb-8 sm:mb-12 flex-shrink-0">
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke="#18181b"
                strokeWidth="0.5"
                fill="transparent"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke="currentColor"
                strokeWidth="1"
                fill="transparent"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                className={`${mode === 'work' ? 'text-accent-focus' : 'text-accent-rest'} transition-all duration-1000 ease-linear`}
              />
            </svg>

            <div className="text-center z-10 select-none px-4">
              <div className="text-[clamp(2.75rem,16vw,5rem)] font-extralight tabular-nums text-text-primary leading-none tracking-tighter">
                {formatTime(timeLeft)}
              </div>
              <div
                className={`text-[10px] font-bold uppercase tracking-[0.4em] mt-4 sm:mt-6 transition-colors duration-500 ${
                  !isActive
                    ? 'text-text-muted'
                    : mode === 'work'
                      ? 'text-accent-focus'
                      : 'text-accent-rest'
                }`}
              >
                {isActive ? (mode === 'work' ? 'Focusing' : 'Resting') : 'Paused'}
              </div>
            </div>
          </div>

          <div className="flex items-center">
            <button
              onClick={onToggleTimer}
              className="w-16 h-16 rounded-full border border-border-control flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-surface-card hover:border-border-focus transition-all duration-300 active:scale-95"
            >
              {isActive ? (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                </svg>
              ) : (
                <svg className="w-6 h-6 ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Right Side: Balancing Spacer */}
        <div className="hidden lg:block lg:order-3 w-64 flex-shrink-0" />
      </div>

      {/* Bottom Footer Area */}
      <div className="min-h-[81px] py-4 flex-shrink-0 flex items-center justify-center relative">
        <div className="w-full max-w-6xl mx-auto flex justify-center">
          {onClearActiveTask && activeTask && (
            <button onClick={onClearActiveTask} className="group flex flex-col items-center">
              <span className="text-text-muted group-hover:text-accent-danger transition-colors text-[10px] font-bold uppercase tracking-[0.2em] py-1">
                Stop Session
              </span>
              <div className="h-px w-0 bg-accent-danger group-hover:w-full transition-all duration-500" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
