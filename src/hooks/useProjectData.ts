import { useState, useEffect, useLayoutEffect, useRef, useCallback } from 'react';
import { AppState, Project, Task, TaskStatus, TimerSession, ViewType } from '../types';
import {
  DEFAULT_TIMER_SESSION,
  createDefaultProject,
  loadAppState,
  saveAppState,
} from '../utils/storage';

export const useProjectData = () => {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const latestStateRef = useRef<AppState>(appState);
  const lastPersistedRef = useRef<AppState | null>(appState);

  const updateAppState = useCallback((updater: (prev: AppState) => AppState) => {
    setAppState((prev) => {
      const next = updater(prev);
      latestStateRef.current = next;
      return next;
    });
  }, []);

  // Persist synchronously before paint whenever state changes
  useLayoutEffect(() => {
    latestStateRef.current = appState;
    if (lastPersistedRef.current !== appState) {
      if (saveAppState(appState)) {
        lastPersistedRef.current = appState;
      }
    }
  }, [appState]);

  // Flush any unpersisted in-memory snapshot when tab hides or unloads
  useEffect(() => {
    const flushState = () => {
      if (lastPersistedRef.current !== latestStateRef.current) {
        if (saveAppState(latestStateRef.current)) {
          lastPersistedRef.current = latestStateRef.current;
        }
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushState();
      }
    };

    window.addEventListener('pagehide', flushState);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('pagehide', flushState);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const setActiveProjectId = useCallback(
    (projectId: string | null) => {
      updateAppState((prev) => ({ ...prev, activeProjectId: projectId }));
    },
    [updateAppState]
  );

  const setActiveTaskId = useCallback(
    (taskId: string | null) => {
      updateAppState((prev) => ({ ...prev, activeTaskId: taskId }));
    },
    [updateAppState]
  );

  const setCurrentView = useCallback(
    (view: ViewType) => {
      updateAppState((prev) => ({ ...prev, currentView: view }));
    },
    [updateAppState]
  );

  const setTimerSession = useCallback(
    (updater: (prev: TimerSession) => TimerSession) => {
      updateAppState((prev) => ({
        ...prev,
        timerSession: updater(prev.timerSession),
      }));
    },
    [updateAppState]
  );

  // Helpers
  const updateActiveProject = useCallback(
    (updater: (p: Project) => Project) => {
      updateAppState((prev) => {
        if (!prev.activeProjectId) return prev;
        return {
          ...prev,
          projects: prev.projects.map((p) => (p.id === prev.activeProjectId ? updater(p) : p)),
        };
      });
    },
    [updateAppState]
  );

  const updateProjectTitle = useCallback(
    (projectId: string, newTitle: string) => {
      updateAppState((prev) => ({
        ...prev,
        projects: prev.projects.map((p) => (p.id === projectId ? { ...p, title: newTitle } : p)),
      }));
    },
    [updateAppState]
  );

  const createProject = useCallback(
    (title: string, days = 0, hours = 0) => {
      const totalMinutes = (days * 24 + hours) * 60;

      const newProject: Project = {
        id: crypto.randomUUID(),
        title: title.trim(),
        ...(totalMinutes > 0 ? { totalTimeMinutes: totalMinutes } : {}),
        timeSpentMinutes: 0,
        tasks: [],
      };

      updateAppState((prev) => ({
        ...prev,
        projects: [...prev.projects, newProject],
        activeProjectId: newProject.id,
      }));
      return newProject.id;
    },
    [updateAppState]
  );

  const deleteProject = useCallback(
    (projectId: string) => {
      updateAppState((prev) => {
        const deletedProject = prev.projects.find((p) => p.id === projectId);
        const remaining = prev.projects.filter((p) => p.id !== projectId);
        const activeTaskDeleted = Boolean(
          prev.activeTaskId && deletedProject?.tasks.some((t) => t.id === prev.activeTaskId)
        );

        if (remaining.length === 0) {
          const freshProject = createDefaultProject();
          return {
            ...prev,
            projects: [freshProject],
            activeProjectId: freshProject.id,
            activeTaskId: activeTaskDeleted ? null : prev.activeTaskId,
            currentView: activeTaskDeleted ? 'kanban' : prev.currentView,
            timerSession: activeTaskDeleted ? { ...DEFAULT_TIMER_SESSION } : prev.timerSession,
          };
        }

        const activeProjectId =
          prev.activeProjectId === projectId ? remaining[0].id : prev.activeProjectId;

        return {
          ...prev,
          projects: remaining,
          activeProjectId,
          activeTaskId: activeTaskDeleted ? null : prev.activeTaskId,
          currentView: activeTaskDeleted ? 'kanban' : prev.currentView,
          timerSession: activeTaskDeleted ? { ...DEFAULT_TIMER_SESSION } : prev.timerSession,
        };
      });
    },
    [updateAppState]
  );

  const addTask = useCallback(
    (title: string, status: TaskStatus = 'todo'): string => {
      const newTask: Task = {
        id: crypto.randomUUID(),
        title: title.trim(),
        status,
        createdAt: Date.now(),
        subtasks: [],
        timeSpentMinutes: 0,
      };
      updateActiveProject((p) => ({ ...p, tasks: [...p.tasks, newTask] }));
      return newTask.id;
    },
    [updateActiveProject]
  );

  const updateProjectForTask = useCallback(
    (taskId: string, updater: (p: Project) => Project) => {
      updateAppState((prev) => {
        const projectWithTask = prev.projects.find((p) => p.tasks.some((t) => t.id === taskId));
        if (!projectWithTask) return prev;
        return {
          ...prev,
          projects: prev.projects.map((p) => (p.id === projectWithTask.id ? updater(p) : p)),
        };
      });
    },
    [updateAppState]
  );

  const updateTaskStatus = useCallback(
    (id: string, status: TaskStatus) => {
      updateAppState((prev) => {
        const projectWithTask = prev.projects.find((p) => p.tasks.some((t) => t.id === id));
        if (!projectWithTask) return prev;
        return {
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectWithTask.id
              ? {
                  ...p,
                  tasks: p.tasks.map((t) => (t.id === id ? { ...t, status } : t)),
                }
              : p
          ),
          activeTaskId: status === 'done' && prev.activeTaskId === id ? null : prev.activeTaskId,
        };
      });
    },
    [updateAppState]
  );

  const deleteTask = useCallback(
    (id: string) => {
      updateAppState((prev) => {
        const projectWithTask = prev.projects.find((p) => p.tasks.some((t) => t.id === id));
        if (!projectWithTask) return prev;
        const isDeletedActiveTask = prev.activeTaskId === id;
        return {
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectWithTask.id
              ? {
                  ...p,
                  tasks: p.tasks.filter((t) => t.id !== id),
                }
              : p
          ),
          activeTaskId: isDeletedActiveTask ? null : prev.activeTaskId,
          currentView: isDeletedActiveTask ? 'kanban' : prev.currentView,
          timerSession: isDeletedActiveTask ? { ...DEFAULT_TIMER_SESSION } : prev.timerSession,
        };
      });
    },
    [updateAppState]
  );

  const addSubtask = useCallback(
    (taskId: string, title: string) => {
      updateProjectForTask(taskId, (p) => ({
        ...p,
        tasks: p.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            subtasks: [...t.subtasks, { id: crypto.randomUUID(), title, completed: false }],
          };
        }),
      }));
    },
    [updateProjectForTask]
  );

  const toggleSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      updateProjectForTask(taskId, (p) => ({
        ...p,
        tasks: p.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            subtasks: t.subtasks.map((st) =>
              st.id === subtaskId ? { ...st, completed: !st.completed } : st
            ),
          };
        }),
      }));
    },
    [updateProjectForTask]
  );

  const deleteSubtask = useCallback(
    (taskId: string, subtaskId: string) => {
      updateProjectForTask(taskId, (p) => ({
        ...p,
        tasks: p.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            subtasks: t.subtasks.filter((st) => st.id !== subtaskId),
          };
        }),
      }));
    },
    [updateProjectForTask]
  );

  const updateTaskTitle = useCallback(
    (taskId: string, newTitle: string) => {
      updateProjectForTask(taskId, (p) => ({
        ...p,
        tasks: p.tasks.map((t) => (t.id === taskId ? { ...t, title: newTitle } : t)),
      }));
    },
    [updateProjectForTask]
  );

  const updateSubtaskTitle = useCallback(
    (taskId: string, subtaskId: string, newTitle: string) => {
      updateProjectForTask(taskId, (p) => ({
        ...p,
        tasks: p.tasks.map((t) => {
          if (t.id !== taskId) return t;
          return {
            ...t,
            subtasks: t.subtasks.map((st) =>
              st.id === subtaskId ? { ...st, title: newTitle } : st
            ),
          };
        }),
      }));
    },
    [updateProjectForTask]
  );

  const moveTask = useCallback(
    (taskId: string, newStatus: TaskStatus, targetIndex: number) => {
      updateAppState((prev) => {
        if (!prev.activeProjectId) return prev;
        const projects = prev.projects.map((p) => {
          if (p.id !== prev.activeProjectId) return p;

          const prevTasks = p.tasks;
          const taskToMove = prevTasks.find((t) => t.id === taskId);
          if (!taskToMove) return p;

          const sourceStatus = taskToMove.status;
          let finalIndex = targetIndex;

          if (sourceStatus === newStatus) {
            const colTasks = prevTasks.filter((t) => t.status === sourceStatus);
            const sourceIndex = colTasks.findIndex((t) => t.id === taskId);
            if (sourceIndex !== -1 && sourceIndex < targetIndex) {
              finalIndex -= 1;
            }
          }

          const remainingTasks = prevTasks.filter((t) => t.id !== taskId);
          const otherColumnsTasks = remainingTasks.filter((t) => t.status !== newStatus);
          const targetColumnTasks = remainingTasks.filter((t) => t.status === newStatus);

          const updatedTask = { ...taskToMove, status: newStatus };
          const safeIndex = Math.max(0, Math.min(finalIndex, targetColumnTasks.length));
          targetColumnTasks.splice(safeIndex, 0, updatedTask);

          return { ...p, tasks: [...otherColumnsTasks, ...targetColumnTasks] };
        });

        return {
          ...prev,
          projects,
          activeTaskId:
            newStatus === 'done' && prev.activeTaskId === taskId ? null : prev.activeTaskId,
        };
      });
    },
    [updateAppState]
  );

  const logTaskTime = useCallback(
    (taskId: string, minutes: number) => {
      if (!taskId || minutes <= 0) return;
      updateAppState((prev) => {
        const projectWithTask = prev.projects.find((p) => p.tasks.some((t) => t.id === taskId));
        if (!projectWithTask) return prev;

        return {
          ...prev,
          projects: prev.projects.map((p) => {
            if (p.id !== projectWithTask.id) return p;
            return {
              ...p,
              timeSpentMinutes: p.timeSpentMinutes + minutes,
              tasks: p.tasks.map((t) =>
                t.id === taskId
                  ? { ...t, timeSpentMinutes: (t.timeSpentMinutes ?? 0) + minutes }
                  : t
              ),
            };
          }),
        };
      });
    },
    [updateAppState]
  );

  return {
    projects: appState.projects,
    activeProjectId: appState.activeProjectId,
    activeTaskId: appState.activeTaskId,
    currentView: appState.currentView,
    timerSession: appState.timerSession,
    setActiveProjectId,
    setActiveTaskId,
    setCurrentView,
    setTimerSession,
    createProject,
    deleteProject,
    updateProjectTitle,
    addTask,
    updateTaskStatus,
    deleteTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    updateTaskTitle,
    updateSubtaskTitle,
    moveTask,
    logTaskTime,
  };
};
