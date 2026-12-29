import React from 'react';
import { TimerViewProps } from '../types';
import { formatDuration } from '../utils/formatTime';

export const TimerView: React.FC<TimerViewProps> = ({
  activeTask,
  activeProject,
  timeLeft,
  isActive,
  mode,
  totalDuration,
  cycleComplete,
  lastLoggedMinutes,
  onToggleTimer,
  onContinueFocus,
  onMarkDone,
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

  const taskLoggedMinutes = activeTask?.timeSpentMinutes ?? 0;

  return (
    <div className="h-full w-full relative flex flex-col overflow-hidden">
      {/* Top Navigation Bar */}
      <div className="h-[77px] flex-shrink-0 flex items-center px-8 relative">
        <div className="w-full max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center min-w-0">
            <div
              className={`flex flex-col gap-1 transition-opacity duration-300 min-w-0 ${activeTask ? 'opacity-100' : 'opacity-0'}`}
            >
              <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">
                Current Task
              </span>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-[15px] font-medium text-blue-400 tracking-tight truncate max-w-[400px]">
                  {activeTask?.title || 'None'}
                </span>
                {activeTask && (
                  <span className="text-xs text-zinc-500 font-normal tabular-nums">
                    {formatDuration(taskLoggedMinutes)} logged
                  </span>
                )}
                {activeProject && (
                  <span className="text-xs text-zinc-600 font-normal tabular-nums">
                    {activeProject.title} · {formatDuration(activeProject.timeSpentMinutes)} /{' '}
                    {formatDuration(activeProject.totalTimeMinutes)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="p-2 -mr-2 text-zinc-500 hover:text-white transition-all hover:rotate-90 duration-500 cursor-pointer"
              title="Back to board"
              aria-label="Close timer view"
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
      <div className="flex-1 flex w-full max-w-6xl mx-auto px-8 overflow-hidden relative">
        {/* Left Side: Subtask List */}
        <div
          className={`hidden md:flex flex-col justify-center w-60 py-8 flex-shrink-0 transition-all duration-700 ${activeTask ? 'opacity-100' : 'opacity-0'}`}
        >
          <div className="flex items-center space-x-2 mb-4">
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500">
              Checklist
            </span>
          </div>

          <div className="relative space-y-3 overflow-y-auto custom-scrollbar-subtle pb-4 pr-4 max-h-[60vh]">
            {activeTask?.subtasks.map((st) => (
              <button
                key={st.id}
                onClick={() =>
                  onToggleSubtask && activeTask && onToggleSubtask(activeTask.id, st.id)
                }
                className="group flex items-center gap-3 text-left w-full relative cursor-pointer"
              >
                <div
                  className={`w-2.5 h-2.5 rounded-full transition-all flex-shrink-0 ${st.completed ? 'bg-blue-500' : 'border border-zinc-700 group-hover:border-zinc-500'}`}
                />
                <span
                  className={`text-[13px] font-normal transition-all duration-300 ${st.completed ? 'text-zinc-500 line-through decoration-zinc-600' : 'text-zinc-300 group-hover:text-white'}`}
                >
                  {st.title}
                </span>
              </button>
            ))}
            {activeTask && (!activeTask.subtasks || activeTask.subtasks.length === 0) && (
              <p className="text-[11px] text-zinc-700 italic">No subtasks defined</p>
            )}
          </div>
        </div>

        {/* Center: Hero Timer Display */}
        <div className="flex-1 flex flex-col items-center justify-center relative">
          {cycleComplete ? (
            <>
              <div className="cycle-complete-ring w-[296px] h-[296px] sm:w-[312px] sm:h-[312px] flex-shrink-0">
                <div className="cycle-complete-ring-inner flex flex-col items-center justify-center text-center px-6 select-none">
                  <div className="text-[64px] sm:text-[68px] font-extralight tracking-tight leading-none tabular-nums text-white">
                    {formatTime(timeLeft)}
                  </div>
                  <div className="mt-3.5 text-[11px] font-medium tracking-[0.22em] uppercase text-emerald-400">
                    Cycle Complete
                  </div>
                  <p className="mt-2 text-[11px] font-normal text-zinc-500 tracking-wide">
                    +{formatDuration(lastLoggedMinutes)} logged
                    {activeProject ? ` to ${activeProject.title}` : ''}
                  </p>
                </div>
              </div>

              <div className="mt-11 flex items-center justify-center gap-4">
                <button
                  type="button"
                  onClick={onContinueFocus}
                  className="px-7 py-2.5 rounded-full bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white text-[13px] font-medium tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer"
                >
                  Continue Focus
                </button>
                <button
                  type="button"
                  onClick={onMarkDone}
                  className="px-7 py-2.5 rounded-full bg-transparent border border-zinc-800 hover:border-zinc-600 hover:bg-zinc-900/50 text-zinc-300 hover:text-white text-[13px] font-medium tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-700 cursor-pointer"
                >
                  Mark Done
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="relative w-80 h-80 flex items-center justify-center mb-12 flex-shrink-0">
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
                    className={`${mode === 'work' ? 'text-blue-500' : 'text-emerald-500'} transition-all duration-1000 ease-linear`}
                  />
                </svg>

                <div className="text-center z-10 select-none">
                  <div className="text-[80px] font-extralight tabular-nums text-white leading-none tracking-tighter">
                    {formatTime(timeLeft)}
                  </div>
                  <div
                    className={`text-[10px] font-bold uppercase tracking-[0.4em] mt-6 transition-colors duration-500 ${mode === 'work' ? 'text-blue-500/40' : 'text-emerald-500/40'}`}
                  >
                    {isActive ? (mode === 'work' ? 'Focusing' : 'Resting') : 'Paused'}
                  </div>
                </div>
              </div>

              <div className="flex items-center">
                <button
                  onClick={onToggleTimer}
                  className="w-16 h-16 rounded-full border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white hover:bg-zinc-900 transition-all duration-300 active:scale-95 cursor-pointer"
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
            </>
          )}
        </div>

        {/* Right Side: Balancing Spacer */}
        <div className="hidden md:block w-60 flex-shrink-0" />
      </div>

      {/* Bottom Footer Area */}
      <div className="h-[81px] flex-shrink-0 flex items-center justify-center relative">
        <div className="w-full max-w-6xl mx-auto flex justify-center">
          {!cycleComplete && onClearActiveTask && activeTask && (
            <button
              onClick={onClearActiveTask}
              className="group flex flex-col items-center cursor-pointer"
            >
              <span className="text-zinc-600 group-hover:text-red-500 transition-colors text-[10px] font-bold uppercase tracking-[0.2em] py-1">
                Stop Session
              </span>
              <div className="h-px w-0 bg-red-500 group-hover:w-full transition-all duration-500" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
