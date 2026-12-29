import React from 'react';
import { TaskStatus, KanbanViewProps } from '../types';
import { ConfirmModal } from './ConfirmModal';
import { formatDuration } from '../utils/formatTime';

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'in-progress', label: 'Active' },
  { id: 'done', label: 'Done' },
];

export const KanbanView: React.FC<KanbanViewProps> = ({
  project,
  onAddTask,
  onAddAndFocus,
  onDelete,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onStartFocus,
  onMoveTask,
  onUpdateTaskTitle,
  onUpdateSubtaskTitle,
  onUpdateProjectTitle,
  onDeleteProject,
  currentSessionMinutes,
  activeTaskId,
}) => {
  const [newTaskTitle, setNewTaskTitle] = React.useState('');
  const [isAdding, setIsAdding] = React.useState(false);
  const composerInputRef = React.useRef<HTMLInputElement>(null);

  const isBoardEmpty = project.tasks.length === 0;
  const isComposerOpen = isAdding || isBoardEmpty;

  React.useEffect(() => {
    if (project.tasks.length === 0) {
      composerInputRef.current?.focus();
    }
  }, [project.tasks.length]);

  // Mobile segmented column state
  const [mobileColumn, setMobileColumn] = React.useState<TaskStatus>('todo');

  // Mobile project header rename & delete state
  const [isEditingProjectTitle, setIsEditingProjectTitle] = React.useState(false);
  const [projectTitleValue, setProjectTitleValue] = React.useState('');
  const [isDeleteProjectModalOpen, setIsDeleteProjectModalOpen] = React.useState(false);

  // Inline editing state
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editValue, setEditValue] = React.useState('');
  const [addingSubtaskId, setAddingSubtaskId] = React.useState<string | null>(null);
  const [subtaskTitle, setSubtaskTitle] = React.useState('');

  // For Drag and Drop
  const [draggedTaskId, setDraggedTaskId] = React.useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = React.useState<TaskStatus | null>(null);
  const [dropIndicator, setDropIndicator] = React.useState<{
    taskId: string;
    position: 'before' | 'after';
  } | null>(null);

  const startEditingProjectTitle = () => {
    setIsEditingProjectTitle(true);
    setProjectTitleValue(project.title);
  };

  const saveProjectTitle = () => {
    if (projectTitleValue.trim()) {
      onUpdateProjectTitle(project.id, projectTitleValue.trim());
    }
    setIsEditingProjectTitle(false);
    setProjectTitleValue('');
  };

  const handleQuickMove = (taskId: string, targetStatus: TaskStatus) => {
    const targetIndex = project.tasks.filter((t) => t.status === targetStatus).length;
    onMoveTask(taskId, targetStatus, targetIndex);
  };

  const startEditing = (id: string, currentTitle: string) => {
    setEditingId(id);
    setEditValue(currentTitle);
    setAddingSubtaskId(null);
  };

  const saveEditing = (taskId: string, subtaskId?: string) => {
    if (subtaskId) {
      if (editValue.trim()) onUpdateSubtaskTitle(taskId, subtaskId, editValue);
    } else {
      if (editValue.trim()) onUpdateTaskTitle(taskId, editValue);
    }
    setEditingId(null);
    setEditValue('');
  };

  const handleSubtaskSubmit = (taskId: string) => {
    if (subtaskTitle.trim()) {
      onAddSubtask(taskId, subtaskTitle);
      setSubtaskTitle('');
      setAddingSubtaskId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskTitle.trim()) {
      onAddTask(newTaskTitle.trim());
      setNewTaskTitle('');
      setIsAdding(false);
    } else {
      composerInputRef.current?.focus();
    }
  };

  const handleAddAndFocusClick = () => {
    if (newTaskTitle.trim()) {
      onAddAndFocus(newTaskTitle.trim());
      setNewTaskTitle('');
      setIsAdding(false);
    } else {
      composerInputRef.current?.focus();
    }
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.effectAllowed = 'move';
    // Transparent drag image or default
  };

  const handleDragOver = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    setDragOverColumn(status);
  };

  const handleTaskDragOver = (e: React.DragEvent, task: { id: string }, status: TaskStatus) => {
    e.preventDefault();
    e.stopPropagation(); // Stop bubbling to column
    setDragOverColumn(status);

    if (draggedTaskId === task.id) {
      setDropIndicator(null);
      return;
    }

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const position = e.clientY < midY ? 'before' : 'after';
    setDropIndicator({ taskId: task.id, position });
  };

  const handleDrop = (e: React.DragEvent, status: TaskStatus) => {
    e.preventDefault();
    setDragOverColumn(null);
    const indicator = dropIndicator;
    setDropIndicator(null);

    if (draggedTaskId) {
      // Calculate new index based on indicator
      let targetIndex = -1; // Default append
      if (indicator) {
        const targetTask = project.tasks.find((t) => t.id === indicator.taskId);
        if (targetTask) {
          // We need the index within the specific column
          const columnTasks = project.tasks.filter((t) => t.status === status);
          const indexInColumn = columnTasks.findIndex((t) => t.id === indicator.taskId);
          if (indexInColumn !== -1) {
            targetIndex = indicator.position === 'before' ? indexInColumn : indexInColumn + 1;
          }
        }
      }

      onMoveTask(draggedTaskId, status, targetIndex);
      setDraggedTaskId(null);
    }
  };

  const { statsString, percentUsed, hasBudget } = React.useMemo(() => {
    const spentMinutes = project.timeSpentMinutes + (currentSessionMinutes || 0);
    const totalMinutes = project.totalTimeMinutes;

    const spentStr = formatDuration(spentMinutes);

    if (!totalMinutes || totalMinutes <= 0) {
      return {
        statsString: `${spentStr} logged`,
        percentUsed: 0,
        hasBudget: false,
      };
    }

    const totalStr = formatDuration(totalMinutes);
    const percent = Math.min(100, (spentMinutes / totalMinutes) * 100);
    return {
      statsString: `${spentStr} / ${totalStr}`,
      percentUsed: percent,
      hasBudget: true,
    };
  }, [project.timeSpentMinutes, project.totalTimeMinutes, currentSessionMinutes]);

  return (
    <div className="h-full flex flex-col px-4 pt-5 pb-24 md:p-6">
      <ConfirmModal
        isOpen={isDeleteProjectModalOpen}
        onClose={() => setIsDeleteProjectModalOpen(false)}
        onConfirm={() => onDeleteProject(project.id)}
        title="Delete Project"
        message="Are you sure you want to delete this project? This will remove all tasks and session history permanently."
        confirmLabel="Delete Project"
        isDestructive
      />

      {/* Header / Stats */}
      <div className={`mb-4 md:mb-6 ${activeTaskId ? 'pt-12 sm:pt-0 sm:pr-[340px]' : ''}`}>
        <div className="flex items-center justify-between gap-2">
          {isEditingProjectTitle ? (
            <input
              autoFocus
              type="text"
              aria-label="Project title"
              value={projectTitleValue}
              onChange={(e) => setProjectTitleValue(e.target.value)}
              onBlur={saveProjectTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') saveProjectTitle();
                if (e.key === 'Escape') setIsEditingProjectTitle(false);
              }}
              className="flex-1 min-w-0 bg-zinc-950 text-white text-xl md:text-2xl font-semibold md:font-light tracking-tight border border-blue-500 rounded-lg px-2.5 py-1 outline-none"
            />
          ) : (
            <h1
              onClick={startEditingProjectTitle}
              title="Tap to rename project"
              className="text-[22px] md:text-2xl font-semibold md:font-light text-white tracking-tight truncate cursor-text hover:text-zinc-200 transition-colors"
            >
              {project.title}
            </h1>
          )}

          {/* Mobile Project Rename & Delete Actions */}
          <div className="flex md:hidden items-center gap-0.5 flex-shrink-0 -mr-2">
            <button
              type="button"
              onClick={startEditingProjectTitle}
              aria-label="Rename project"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-900 transition-colors"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
                />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setIsDeleteProjectModalOpen(true)}
              aria-label="Delete project"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-red-400 hover:bg-zinc-900 transition-colors"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5 mt-2 md:mt-1">
          {hasBudget && (
            <div className="h-1.5 w-28 md:w-24 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className={`h-full ${percentUsed > 90 ? 'bg-red-500' : 'bg-blue-500'}`}
                style={{ width: `${percentUsed}%` }}
              />
            </div>
          )}
          <span className="text-xs text-zinc-500 font-mono">{statsString}</span>
        </div>
      </div>

      {/* Mobile Segmented Column Switcher */}
      <div
        role="tablist"
        aria-label="Kanban columns"
        className="md:hidden w-full grid grid-cols-3 p-1 mb-4 bg-zinc-900/70 border border-zinc-800/80 rounded-xl flex-shrink-0"
      >
        {COLUMNS.map((col) => {
          const count = project.tasks.filter((t) => t.status === col.id).length;
          const isSelected = mobileColumn === col.id;
          return (
            <button
              key={col.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setMobileColumn(col.id)}
              className={`py-2 px-2 rounded-lg text-xs transition-all flex items-center justify-center gap-1.5 ${
                isSelected
                  ? 'font-semibold text-white bg-zinc-800 shadow-sm'
                  : 'font-medium text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <span>{col.label}</span>
              <span className={`font-mono ${isSelected ? 'text-zinc-300' : 'text-zinc-600'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Board */}
      <div className="flex-1 flex gap-4 overflow-x-hidden md:overflow-x-auto pb-2 md:pb-4 min-h-0">
        {COLUMNS.map((col) => {
          const tasks = project.tasks.filter((t) => t.status === col.id);

          return (
            <div
              key={col.id}
              className={`${col.id === mobileColumn ? 'flex' : 'hidden md:flex'} w-full md:flex-1 md:min-w-[320px] flex-col rounded-2xl md:rounded-lg bg-zinc-900/50 border transition-colors ${dragOverColumn === col.id ? 'border-blue-500/30 bg-blue-500/5' : 'border-zinc-800/70 md:border-zinc-800/50'}`}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDrop={(e) => handleDrop(e, col.id)}
            >
              <div className="hidden md:flex p-3 border-b border-zinc-800/50 justify-between items-center">
                <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                  {col.label}
                </h3>
                <span className="text-xs text-zinc-600 font-mono">{tasks.length}</span>
              </div>

              <div className="flex-1 p-3 md:p-2 space-y-3 md:space-y-2 overflow-y-auto relative">
                {tasks.length === 0 && draggedTaskId && (
                  <div
                    className={`h-24 border-2 border-dashed rounded flex items-center justify-center text-sm transition-all duration-300 ${dragOverColumn === col.id ? 'border-blue-500/50 bg-blue-500/5 text-blue-400' : 'border-zinc-800/50 text-zinc-700'}`}
                  >
                    Drop me here
                  </div>
                )}

                {tasks.map((task) => (
                  <React.Fragment key={task.id}>
                    {/* Drop Indicator Before */}
                    {dropIndicator?.taskId === task.id && dropIndicator.position === 'before' && (
                      <div className="h-0.5 w-full bg-blue-500 rounded-full my-1 animate-pulse" />
                    )}

                    <div
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={() => setDraggedTaskId(null)}
                      onDragOver={(e) => handleTaskDragOver(e, task, col.id)}
                      className={`group bg-zinc-900 border p-3.5 md:p-3 rounded-xl md:rounded cursor-move shadow-sm active:cursor-grabbing relative transition-all duration-300 ${
                        activeTaskId === task.id
                          ? 'border-blue-500/40 shadow-[0_0_15px_rgba(59,130,246,0.12)]'
                          : 'border-zinc-800 hover:border-zinc-700'
                      } ${draggedTaskId === task.id ? 'opacity-20 scale-95' : 'opacity-100'}`}
                    >
                      <div className="flex justify-between items-start gap-2 mb-2">
                        {editingId === task.id ? (
                          <input
                            autoFocus
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onBlur={() => saveEditing(task.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEditing(task.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            className="text-sm bg-zinc-950 text-white w-full border border-blue-500 rounded px-1 outline-none"
                          />
                        ) : (
                          <p
                            onClick={() => startEditing(task.id, task.title)}
                            className="text-sm font-medium md:font-normal text-zinc-100 md:text-zinc-200 leading-snug cursor-text hover:text-white flex-1 min-w-0"
                          >
                            {task.title}
                          </p>
                        )}

                        <button
                          type="button"
                          aria-label={`Delete task ${task.title}`}
                          onClick={() => onDelete(task.id)}
                          className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 flex items-center justify-center -mr-2.5 -mt-2.5 md:mr-0 md:mt-0 md:ml-2 text-zinc-500 md:text-zinc-600 hover:text-red-400 transition-colors flex-shrink-0"
                        >
                          &times;
                        </button>
                      </div>

                      {/* Subtasks */}
                      {(task.subtasks.length > 0 || addingSubtaskId === task.id) && (
                        <div className="space-y-0.5 md:space-y-1 mt-2 md:mt-3 pl-0.5">
                          {task.subtasks.map((st) => (
                            <div
                              key={st.id}
                              className="min-h-[44px] md:min-h-0 flex items-center gap-2 text-xs group/sub"
                            >
                              <button
                                type="button"
                                aria-label={`Toggle subtask ${st.title}`}
                                onClick={() => onToggleSubtask(task.id, st.id)}
                                className={`w-4 h-4 md:w-3 md:h-3 border rounded-sm flex items-center justify-center flex-shrink-0 ${st.completed ? 'bg-blue-600 border-blue-600 md:bg-zinc-700 md:border-zinc-700' : 'border-zinc-600'}`}
                              >
                                {st.completed && (
                                  <svg
                                    className="w-2.5 h-2.5 md:w-2 md:h-2 text-white"
                                    viewBox="0 0 24 24"
                                  >
                                    <path
                                      fill="currentColor"
                                      d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"
                                    />
                                  </svg>
                                )}
                              </button>

                              {editingId === st.id ? (
                                <input
                                  autoFocus
                                  type="text"
                                  value={editValue}
                                  onChange={(e) => setEditValue(e.target.value)}
                                  onBlur={() => saveEditing(task.id, st.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveEditing(task.id, st.id);
                                    if (e.key === 'Escape') setEditingId(null);
                                  }}
                                  className="flex-1 bg-zinc-950 text-white border border-blue-500 rounded px-1 outline-none"
                                />
                              ) : (
                                <span
                                  onClick={() => startEditing(st.id, st.title)}
                                  className={`flex-1 truncate cursor-text hover:text-zinc-300 ${st.completed ? 'text-zinc-500 md:text-zinc-600 line-through' : 'text-zinc-300 md:text-zinc-400'}`}
                                >
                                  {st.title}
                                </span>
                              )}

                              <button
                                type="button"
                                aria-label={`Delete subtask ${st.title}`}
                                onClick={() => onDeleteSubtask(task.id, st.id)}
                                className="opacity-100 md:opacity-0 md:group-hover/sub:opacity-100 focus-visible:opacity-100 min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 flex items-center justify-center -mr-2.5 md:mr-0 text-xs md:text-[10px] text-zinc-500 md:text-zinc-600 hover:text-red-400 transition-colors flex-shrink-0"
                              >
                                &times;
                              </button>
                            </div>
                          ))}

                          {addingSubtaskId === task.id && (
                            <div className="flex items-center gap-2 mt-1 animate-in fade-in zoom-in-95 duration-200">
                              <div className="w-3 h-3 border border-zinc-700 rounded-sm border-dashed"></div>
                              <input
                                autoFocus
                                type="text"
                                placeholder="Subtask..."
                                value={subtaskTitle}
                                onChange={(e) => setSubtaskTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSubtaskSubmit(task.id);
                                  if (e.key === 'Escape') setAddingSubtaskId(null);
                                }}
                                onBlur={() => setAddingSubtaskId(null)}
                                className="flex-1 bg-transparent text-xs text-white placeholder:text-zinc-600 outline-none"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {/* Actions */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-zinc-800/50">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setAddingSubtaskId(task.id);
                              setSubtaskTitle('');
                            }}
                            className="text-[11px] uppercase font-semibold tracking-wider text-zinc-500 hover:text-zinc-300 transition-colors py-1 cursor-pointer"
                          >
                            + Sub
                          </button>

                          {col.id !== 'done' &&
                            (activeTaskId === task.id ? (
                              <button
                                type="button"
                                onClick={() => onStartFocus(task.id)}
                                title="Return to Focus Timer"
                                className="text-[11px] uppercase font-semibold tracking-wider text-blue-400 bg-blue-500/15 border border-blue-500/30 px-2 py-1 rounded hover:bg-blue-500/25 transition-colors cursor-pointer"
                              >
                                Active
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onStartFocus(task.id)}
                                title="Start Focus Session"
                                className="flex items-center gap-1 text-[11px] uppercase font-semibold tracking-wider text-blue-400 hover:text-blue-300 bg-blue-500/10 hover:bg-blue-500/20 px-2 py-1 rounded transition-colors cursor-pointer"
                              >
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                                  <path d="M8 5.14v14l11-7-11-7z" />
                                </svg>
                                <span>Focus</span>
                              </button>
                            ))}

                          {(task.timeSpentMinutes ?? 0) > 0 && (
                            <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                              {formatDuration(task.timeSpentMinutes ?? 0)}
                            </span>
                          )}
                        </div>

                        {/* One-tap Status Progression Actions */}
                        <div className="flex items-center gap-1.5">
                          {col.id === 'todo' && (
                            <button
                              type="button"
                              onClick={() => handleQuickMove(task.id, 'in-progress')}
                              className="px-2 py-1 rounded-md bg-blue-500/15 text-blue-400 hover:bg-blue-500/25 text-xs font-medium transition-colors cursor-pointer"
                            >
                              Move to Active &rarr;
                            </button>
                          )}
                          {col.id === 'in-progress' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleQuickMove(task.id, 'todo')}
                                className="px-2 py-1 rounded-md bg-zinc-800/70 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 text-xs font-medium transition-colors cursor-pointer"
                              >
                                &larr; To Do
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickMove(task.id, 'done')}
                                className="px-2 py-1 rounded-md bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 text-xs font-medium transition-colors cursor-pointer"
                              >
                                Done &#10003;
                              </button>
                            </>
                          )}
                          {col.id === 'done' && (
                            <button
                              type="button"
                              onClick={() => handleQuickMove(task.id, 'in-progress')}
                              className="px-2 py-1 rounded-md bg-zinc-800/70 text-zinc-300 hover:text-white hover:bg-zinc-800 text-xs font-medium transition-colors cursor-pointer"
                            >
                              &larr; Active
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                    {/* Drop Indicator After */}
                    {dropIndicator?.taskId === task.id && dropIndicator.position === 'after' && (
                      <div className="h-0.5 w-full bg-blue-500 rounded-full my-1 animate-pulse" />
                    )}
                  </React.Fragment>
                ))}

                {/* Inline Task Composer inside To Do when open */}
                {col.id === 'todo' && isComposerOpen && (
                  <form onSubmit={handleSubmit} className="p-1 space-y-2.5">
                    <input
                      ref={composerInputRef}
                      autoFocus
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape' && !isBoardEmpty) {
                          setIsAdding(false);
                          setNewTaskTitle('');
                        }
                      }}
                      placeholder="Task title..."
                      className="w-full rounded-lg border border-blue-500/70 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-zinc-500 ring-1 ring-blue-500/30 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500/40"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAddAndFocusClick}
                        className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-500 cursor-pointer"
                      >
                        <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                        <span>Add &amp; Focus</span>
                      </button>
                      <button
                        type="submit"
                        className="rounded-md bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-700 cursor-pointer"
                      >
                        Add
                      </button>
                      {!isBoardEmpty && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsAdding(false);
                            setNewTaskTitle('');
                          }}
                          className="ml-auto rounded-md px-2 py-1.5 text-xs text-zinc-500 transition-colors hover:text-zinc-300 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </div>

              {/* Add Task Button at Bottom of To Do when composer is collapsed */}
              {col.id === 'todo' && !isComposerOpen && (
                <div className="p-3 border-t border-zinc-800/50 bg-zinc-900/30">
                  <button
                    type="button"
                    onClick={() => setIsAdding(true)}
                    className="w-full py-3 md:py-2 text-xs font-medium text-zinc-400 md:text-zinc-500 border border-dashed border-zinc-700/80 md:border-zinc-800 rounded-xl md:rounded hover:border-zinc-500 md:hover:border-zinc-700 hover:text-zinc-200 md:hover:text-zinc-400 hover:bg-zinc-900 transition-all cursor-pointer"
                  >
                    + Add Task
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
