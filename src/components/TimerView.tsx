import React, { useState, useRef, useEffect } from 'react';
import { TimerViewProps } from '../types';

export const TimerView: React.FC<TimerViewProps> = ({
  activeTask,
  openTasks = [],
  timeLeft,
  isActive,
  mode,
  totalDuration,
  onToggleTimer,
  onSelectTask,
  onAddSubtask,
  onToggleSubtask,
  onClearActiveTask,
  onClose,
}) => {
  const [isTaskPickerOpen, setIsTaskPickerOpen] = useState(false);
  const [isAddingSubtask, setIsAddingSubtask] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const taskPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isTaskPickerOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (taskPickerRef.current && !taskPickerRef.current.contains(event.target as Node)) {
        setIsTaskPickerOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsTaskPickerOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isTaskPickerOpen]);

  const handleSubtaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !onAddSubtask) return;
    const trimmed = newSubtaskTitle.trim();
    if (trimmed) {
      onAddSubtask(activeTask.id, trimmed);
      setNewSubtaskTitle('');
    }
    setIsAddingSubtask(false);
  };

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
    <div className="h-full w-full relative flex flex-col overflow-hidden">
      {/* Top Navigation Bar */}
      <div className="h-[77px] flex-shrink-0 flex items-center px-8 relative z-30">
        <div className="w-full max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="relative" ref={taskPickerRef}>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600 mb-0.5">
                Current Task
              </span>
              {onSelectTask ? (
                <button
                  type="button"
                  onClick={() => setIsTaskPickerOpen((prev) => !prev)}
                  aria-expanded={isTaskPickerOpen}
                  aria-haspopup="listbox"
                  className={`flex items-center gap-2 text-left rounded-lg transition-colors cursor-pointer group ${
                    activeTask
                      ? 'text-xs font-semibold text-blue-500 hover:text-blue-400 py-0.5'
                      : 'text-xs font-medium text-zinc-300 hover:text-white bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 px-3 py-1.5 mt-0.5'
                  }`}
                >
                  <span className="truncate max-w-[220px] sm:max-w-[360px]">
                    {activeTask?.title || 'Select a task'}
                  </span>
                  <svg
                    className={`w-3.5 h-3.5 shrink-0 text-zinc-500 group-hover:text-zinc-300 transition-transform duration-200 ${
                      isTaskPickerOpen ? 'rotate-180' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>
              ) : (
                <span className="text-xs font-semibold text-blue-500 truncate max-w-[400px]">
                  {activeTask?.title || 'None'}
                </span>
              )}
            </div>

            {isTaskPickerOpen && onSelectTask && (
              <div
                role="listbox"
                aria-label="Select a task to focus on"
                className="absolute left-0 top-full mt-2 w-72 sm:w-80 rounded-xl bg-zinc-950/95 backdrop-blur-xl border border-zinc-800 shadow-2xl py-1.5 z-50 max-h-64 overflow-y-auto"
              >
                {openTasks.length > 0 ? (
                  openTasks.map((task) => {
                    const isSelected = activeTask?.id === task.id;
                    return (
                      <button
                        key={task.id}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => {
                          onSelectTask(task.id);
                          setIsTaskPickerOpen(false);
                          setIsAddingSubtask(false);
                          setNewSubtaskTitle('');
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-500/10 text-blue-400'
                            : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                        }`}
                      >
                        <span className="text-xs font-medium truncate">{task.title}</span>
                        <span
                          className={`text-[10px] uppercase font-semibold tracking-wider px-1.5 py-0.5 rounded shrink-0 ${
                            task.status === 'in-progress'
                              ? 'bg-blue-500/15 text-blue-400'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {task.status === 'in-progress' ? 'Active' : 'To Do'}
                        </span>
                      </button>
                    );
                  })
                ) : (
                  <div className="px-3 py-3 text-xs text-zinc-500 text-center">
                    No open tasks available
                  </div>
                )}
              </div>
            )}
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="p-2 -mr-2 text-zinc-500 hover:text-white transition-all hover:rotate-90 duration-500 cursor-pointer"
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
      <div className="flex-1 flex w-full max-w-6xl mx-auto px-8 overflow-hidden relative">
        {/* Left Side: Subtask List */}
        <div
          className={`hidden md:flex flex-col w-56 lg:w-64 pt-8 pb-12 flex-shrink-0 transition-all duration-700 ${activeTask ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        >
          <div className="flex items-center space-x-2 mb-6">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-zinc-600">
              Checklist
            </span>
          </div>

          <div className="relative space-y-4 overflow-y-auto custom-scrollbar-subtle pb-4 pr-4">
            {activeTask?.subtasks.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() =>
                  onToggleSubtask && activeTask && onToggleSubtask(activeTask.id, st.id)
                }
                className="group flex items-center gap-4 text-left w-full relative cursor-pointer"
              >
                <div
                  className={`w-2 h-2 rounded-full border transition-all flex-shrink-0 ${st.completed ? 'bg-blue-600 border-blue-600' : 'bg-zinc-950 border-zinc-800 group-hover:border-zinc-500'}`}
                />
                <span
                  className={`text-[12px] font-medium transition-all duration-300 ${st.completed ? 'text-zinc-600 line-through' : 'text-zinc-400 group-hover:text-zinc-200'}`}
                >
                  {st.title}
                </span>
              </button>
            ))}
            {activeTask &&
              (!activeTask.subtasks || activeTask.subtasks.length === 0) &&
              !isAddingSubtask && (
                <p className="text-[11px] text-zinc-700 italic">No subtasks defined</p>
              )}

            {activeTask && onAddSubtask && (
              <div className="pt-1">
                {isAddingSubtask ? (
                  <form onSubmit={handleSubtaskSubmit} className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full border border-dashed border-zinc-600 flex-shrink-0" />
                    <input
                      autoFocus
                      type="text"
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      onBlur={() => {
                        if (!newSubtaskTitle.trim()) {
                          setIsAddingSubtask(false);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setNewSubtaskTitle('');
                          setIsAddingSubtask(false);
                        }
                      }}
                      placeholder="New subtask..."
                      className="flex-1 min-w-0 bg-transparent border-b border-zinc-800 focus:border-blue-500 text-xs text-zinc-200 placeholder:text-zinc-600 py-0.5 outline-none transition-colors"
                    />
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsAddingSubtask(true)}
                    className="flex items-center gap-2 text-[11px] font-medium text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                  >
                    <span>+ Add subtask</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Center: Hero Timer Display */}
        <div className="flex-1 flex flex-col items-center justify-center relative">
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
        </div>

        {/* Right Side: Balancing Spacer */}
        <div className="hidden lg:block w-64 flex-shrink-0" />
      </div>

      {/* Bottom Footer Area */}
      <div className="h-[81px] flex-shrink-0 flex items-center justify-center relative">
        <div className="w-full max-w-6xl mx-auto flex justify-center">
          {onClearActiveTask && activeTask && (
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
