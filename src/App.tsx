import React, { useState, useCallback, Suspense } from 'react';
import { useProjectData } from './hooks/useProjectData';
import { useTimer } from './hooks/useTimer';
import { Navigation } from './components/Navigation';
import { CreateProjectModal } from './components/CreateProjectModal';
import { MiniTimer } from './components/MiniTimer';
import { computeElapsedWorkMinutes } from './utils/formatTime';
import { DEFAULT_TIMER_SESSION, POMODORO_TIME, clampRemainingSeconds } from './utils/storage';

// Lazy load views for performance
const KanbanView = React.lazy(() =>
  import('./components/KanbanView').then((module) => ({ default: module.KanbanView }))
);
const TimerView = React.lazy(() =>
  import('./components/TimerView').then((module) => ({ default: module.TimerView }))
);

function App() {
  const {
    projects,
    activeProjectId,
    activeTaskId,
    currentView,
    timerSession,
    setActiveProjectId,
    setCurrentView,
    setTimerSession,
    createProject,
    deleteProject,
    addTask,
    updateTaskStatus,
    deleteTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    updateTaskTitle,
    updateSubtaskTitle,
    moveTask,
    setActiveTaskId,
    logTaskTime,
    updateProjectTitle,
  } = useProjectData();

  const [isModalOpen, setIsModalOpen] = useState(false);

  // Sidebar is open in kanban mode, closed in timer mode
  const isSidebarOpen = currentView === 'kanban';

  const activeProject = projects.find((p) => p.id === activeProjectId) || null;
  const activeTaskProject = activeTaskId
    ? projects.find((p) => p.tasks.some((t) => t.id === activeTaskId)) || undefined
    : undefined;
  const activeTask = activeTaskProject?.tasks.find((t) => t.id === activeTaskId);

  const handleSessionComplete = useCallback(
    (mins: number) => {
      if (activeTaskId) {
        logTaskTime(activeTaskId, mins);
      }
    },
    [activeTaskId, logTaskTime]
  );

  const handleSequenceComplete = useCallback(() => {
    if (!activeTaskId) {
      setTimerSession(() => ({ ...DEFAULT_TIMER_SESSION }));
    }
  }, [activeTaskId, setTimerSession]);

  const timer = useTimer({
    session: timerSession,
    onSessionChange: setTimerSession,
    onSessionComplete: handleSessionComplete,
    onSequenceComplete: handleSequenceComplete,
  });

  const commitElapsedWorkTime = useCallback(
    (taskId: string | null) => {
      if (
        !taskId ||
        timerSession.mode !== 'work' ||
        timerSession.cycleComplete ||
        timerSession.workCredited
      ) {
        return;
      }

      const effectiveRemainingSeconds =
        timerSession.isActive && timerSession.endTimeMs !== null
          ? clampRemainingSeconds((timerSession.endTimeMs - Date.now()) / 1000, 'work')
          : timerSession.remainingSeconds;
      const elapsedMinutes = computeElapsedWorkMinutes(POMODORO_TIME, effectiveRemainingSeconds);
      if (elapsedMinutes > 0) {
        logTaskTime(taskId, elapsedMinutes);
      }
    },
    [timerSession, logTaskTime]
  );

  const handleStartFocus = (taskId: string) => {
    const targetTask = projects.flatMap((p) => p.tasks).find((t) => t.id === taskId);
    if (targetTask && targetTask.status === 'todo') {
      updateTaskStatus(taskId, 'in-progress');
    }

    if (taskId === activeTaskId) {
      setCurrentView('timer');
      return;
    }

    if (activeTaskId) {
      commitElapsedWorkTime(activeTaskId);
    }

    setActiveTaskId(taskId);
    setCurrentView('timer');
    timer.resetTimer(true);
  };

  const handleAddAndFocus = (title: string) => {
    if (activeTaskId) {
      commitElapsedWorkTime(activeTaskId);
    }
    const newTaskId = addTask(title, 'in-progress');
    setActiveTaskId(newTaskId);
    setCurrentView('timer');
    timer.resetTimer(true);
  };

  const handleContinueFocus = () => {
    timer.resetTimer(true);
  };

  const handleMarkDone = () => {
    if (activeTaskId) {
      updateTaskStatus(activeTaskId, 'done');
    }
    timer.resetTimer(false);
    setActiveTaskId(null);
    setCurrentView('kanban');
  };

  const handleStopSession = () => {
    commitElapsedWorkTime(activeTaskId);
    timer.resetTimer(false);
    setActiveTaskId(null);
    setCurrentView('kanban');
  };

  const handleDeleteProject = (projectId: string) => {
    deleteProject(projectId);
  };

  const handleDeleteTask = (taskId: string) => {
    deleteTask(taskId);
  };

  const openTasks = React.useMemo(() => {
    const sourceTasks = activeProject ? activeProject.tasks : projects.flatMap((p) => p.tasks);
    const inProgress = sourceTasks.filter((t) => t.status === 'in-progress');
    const todo = sourceTasks.filter((t) => t.status === 'todo');
    return [...inProgress, ...todo];
  }, [activeProject, projects]);

  const isViewingActiveTaskProject =
    !!activeProject && !!activeTaskProject && activeProject.id === activeTaskProject.id;

  return (
    <div className="flex h-screen bg-black text-zinc-100 font-sans selection:bg-blue-500/30">
      <Navigation
        projects={projects}
        activeProjectId={activeProjectId}
        onSelectProject={(id) => {
          setActiveProjectId(id);
          setCurrentView('kanban');
        }}
        onAddProject={() => setIsModalOpen(true)}
        currentView={currentView}
        onViewChange={setCurrentView}
        onDeleteProject={handleDeleteProject}
        onUpdateProjectTitle={updateProjectTitle}
        isOpen={isSidebarOpen}
      />

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative transition-all duration-300">
        {/* Mini Timer Overlay */}
        {currentView !== 'timer' && activeTask && (
          <MiniTimer
            timeLeft={timer.timeLeft}
            mode={timer.mode}
            isActive={timer.isActive}
            taskTitle={activeTask.title}
            cycleComplete={timer.cycleComplete}
            onClick={() => setCurrentView('timer')}
            onToggleTimer={timer.toggleTimer}
          />
        )}

        <Suspense
          fallback={
            <div className="flex items-center justify-center h-full text-zinc-500">Loading...</div>
          }
        >
          {currentView === 'kanban' ? (
            activeProject ? (
              <KanbanView
                key={activeProject.id}
                project={activeProject}
                onAddTask={addTask}
                onAddAndFocus={handleAddAndFocus}
                onDelete={handleDeleteTask}
                onAddSubtask={addSubtask}
                onToggleSubtask={toggleSubtask}
                onDeleteSubtask={deleteSubtask}
                onUpdateTaskTitle={updateTaskTitle}
                onUpdateSubtaskTitle={updateSubtaskTitle}
                onUpdateProjectTitle={updateProjectTitle}
                onDeleteProject={handleDeleteProject}
                onStartFocus={handleStartFocus}
                onMoveTask={(taskId, newStatus, targetIndex) => {
                  if (taskId === activeTaskId && newStatus === 'done') {
                    commitElapsedWorkTime(activeTaskId);
                    timer.resetTimer(false);
                    setActiveTaskId(null);
                  }
                  moveTask(taskId, newStatus, targetIndex);
                }}
                currentSessionMinutes={
                  isViewingActiveTaskProject &&
                  timer.mode === 'work' &&
                  !timer.cycleComplete &&
                  activeTask
                    ? Math.max(0, (timer.totalDuration - timer.timeLeft) / 60)
                    : 0
                }
                activeTaskId={activeTaskId}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-zinc-500 space-y-4">
                <p className="text-zinc-400">Select a project to get started</p>
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="px-4 py-2 bg-blue-600 rounded hover:bg-blue-500 text-white text-sm"
                >
                  Create Project
                </button>
              </div>
            )
          ) : currentView === 'timer' ? (
            <TimerView
              activeTask={activeTask}
              activeProject={activeTaskProject}
              openTasks={openTasks}
              timeLeft={timer.timeLeft}
              isActive={timer.isActive}
              mode={timer.mode}
              totalDuration={timer.totalDuration}
              cycleComplete={timer.cycleComplete}
              lastLoggedMinutes={timer.lastLoggedMinutes}
              onToggleTimer={timer.toggleTimer}
              onContinueFocus={handleContinueFocus}
              onMarkDone={handleMarkDone}
              onSelectTask={handleStartFocus}
              onAddSubtask={addSubtask}
              onToggleSubtask={toggleSubtask}
              onClearActiveTask={handleStopSession}
              onClose={() => setCurrentView('kanban')}
            />
          ) : null}
        </Suspense>
      </main>

      {isModalOpen && (
        <CreateProjectModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onCreate={(title, days, hours) => {
            createProject(title, days, hours);
            setIsModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

export default App;
