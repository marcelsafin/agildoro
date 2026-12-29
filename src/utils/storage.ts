import type {
  AppState,
  Project,
  Subtask,
  Task,
  TaskStatus,
  TimerMode,
  TimerSession,
  ViewType,
} from '../types';

export const STORAGE_KEY = 'focusloop_data_v4';
export const LEGACY_STORAGE_KEY = 'focusloop_data_v3';
export const APP_STATE_VERSION = 4;

export const POMODORO_TIME = 25 * 60;
export const SHORT_BREAK = 5 * 60;
export const WORK_CREDIT_MINUTES = 25;

export const DEFAULT_TIMER_SESSION: TimerSession = {
  mode: 'work',
  isActive: false,
  endTimeMs: null,
  remainingSeconds: POMODORO_TIME,
  workCredited: false,
  cycleComplete: false,
  lastLoggedMinutes: WORK_CREDIT_MINUTES,
};

export interface ReconcileResult {
  session: TimerSession;
  creditWorkMinutes: number;
  sequenceCompleted: boolean;
  phaseChanged: boolean;
}

export const createDefaultProject = (): Project => ({
  id: crypto.randomUUID(),
  title: 'Today',
  timeSpentMinutes: 0,
  tasks: [],
});

export const getPhaseDuration = (mode: TimerMode): number =>
  mode === 'work' ? POMODORO_TIME : SHORT_BREAK;

export const clampRemainingSeconds = (seconds: number, mode: TimerMode): number => {
  const total = getPhaseDuration(mode);
  if (!Number.isFinite(seconds)) return total;
  return Math.max(0, Math.min(total, Math.ceil(seconds)));
};

export const createDefaultAppState = (): AppState => {
  const defaultProject = createDefaultProject();
  return {
    version: APP_STATE_VERSION,
    projects: [defaultProject],
    activeProjectId: defaultProject.id,
    activeTaskId: null,
    currentView: 'kanban',
    timerSession: { ...DEFAULT_TIMER_SESSION },
  };
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isValidTaskStatus = (value: unknown): value is TaskStatus =>
  value === 'todo' || value === 'in-progress' || value === 'done';

const isValidViewType = (value: unknown): value is ViewType =>
  value === 'kanban' || value === 'timer';

const isValidTimerMode = (value: unknown): value is TimerMode =>
  value === 'work' || value === 'break';

const normalizeSubtask = (raw: unknown): Subtask | null => {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.title !== 'string') return null;
  return {
    id: raw.id,
    title: raw.title,
    completed: Boolean(raw.completed),
  };
};

const normalizeTask = (raw: unknown): Task | null => {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.title !== 'string') return null;

  const subtasks: Subtask[] = Array.isArray(raw.subtasks)
    ? raw.subtasks.map(normalizeSubtask).filter((st): st is Subtask => st !== null)
    : [];

  const timeSpentMinutes =
    typeof raw.timeSpentMinutes === 'number' &&
    Number.isFinite(raw.timeSpentMinutes) &&
    raw.timeSpentMinutes >= 0
      ? raw.timeSpentMinutes
      : 0;

  const task: Task = {
    id: raw.id,
    title: raw.title,
    status: isValidTaskStatus(raw.status) ? raw.status : 'todo',
    createdAt:
      typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
        ? raw.createdAt
        : Date.now(),
    subtasks,
    timeSpentMinutes,
  };

  if (typeof raw.description === 'string') {
    task.description = raw.description;
  }

  return task;
};

const normalizeProject = (raw: unknown): Project | null => {
  if (!isRecord(raw)) return null;
  if (typeof raw.id !== 'string' || typeof raw.title !== 'string') return null;

  const totalTimeMinutes =
    typeof raw.totalTimeMinutes === 'number' &&
    Number.isFinite(raw.totalTimeMinutes) &&
    raw.totalTimeMinutes > 0
      ? raw.totalTimeMinutes
      : undefined;

  const timeSpentMinutes =
    typeof raw.timeSpentMinutes === 'number' &&
    Number.isFinite(raw.timeSpentMinutes) &&
    raw.timeSpentMinutes >= 0
      ? raw.timeSpentMinutes
      : 0;

  const tasks: Task[] = Array.isArray(raw.tasks)
    ? raw.tasks.map(normalizeTask).filter((t): t is Task => t !== null)
    : [];

  return {
    id: raw.id,
    title: raw.title,
    ...(totalTimeMinutes !== undefined ? { totalTimeMinutes } : {}),
    timeSpentMinutes,
    tasks,
  };
};

const normalizeTimerSession = (raw: unknown): TimerSession => {
  if (!isRecord(raw)) {
    return { ...DEFAULT_TIMER_SESSION };
  }

  const mode: TimerMode = isValidTimerMode(raw.mode) ? raw.mode : 'work';
  const cycleComplete = typeof raw.cycleComplete === 'boolean' ? raw.cycleComplete : false;
  const isActive = !cycleComplete && typeof raw.isActive === 'boolean' ? raw.isActive : false;
  const endTimeMs =
    typeof raw.endTimeMs === 'number' && Number.isFinite(raw.endTimeMs) ? raw.endTimeMs : null;
  const rawRemaining =
    typeof raw.remainingSeconds === 'number' && Number.isFinite(raw.remainingSeconds)
      ? raw.remainingSeconds
      : getPhaseDuration(mode);
  const remainingSeconds = clampRemainingSeconds(rawRemaining, mode);
  const workCredited =
    typeof raw.workCredited === 'boolean' ? raw.workCredited : mode === 'break' || cycleComplete;
  const lastLoggedMinutes =
    typeof raw.lastLoggedMinutes === 'number' &&
    Number.isFinite(raw.lastLoggedMinutes) &&
    raw.lastLoggedMinutes > 0
      ? raw.lastLoggedMinutes
      : WORK_CREDIT_MINUTES;

  return {
    mode,
    isActive,
    endTimeMs: isActive ? endTimeMs : null,
    remainingSeconds,
    workCredited,
    cycleComplete,
    lastLoggedMinutes,
  };
};

export const reconcileTimerSession = (
  session: TimerSession,
  nowMs: number = Date.now()
): ReconcileResult => {
  const totalDuration = getPhaseDuration(session.mode);

  if (!session.isActive) {
    const clamped = clampRemainingSeconds(session.remainingSeconds, session.mode);
    return {
      session: {
        ...session,
        endTimeMs: null,
        remainingSeconds: clamped,
      },
      creditWorkMinutes: 0,
      sequenceCompleted: false,
      phaseChanged: false,
    };
  }

  const effectiveEndTimeMs =
    session.endTimeMs !== null && Number.isFinite(session.endTimeMs)
      ? session.endTimeMs
      : nowMs + clampRemainingSeconds(session.remainingSeconds, session.mode) * 1000;

  const rawRemainingMs = effectiveEndTimeMs - nowMs;

  if (session.mode === 'work') {
    if (rawRemainingMs > 0) {
      const rawRemainingSeconds = Math.ceil(rawRemainingMs / 1000);
      const clampedSeconds = Math.max(0, Math.min(totalDuration, rawRemainingSeconds));
      const adjustedEndTimeMs =
        rawRemainingSeconds > totalDuration ? nowMs + totalDuration * 1000 : effectiveEndTimeMs;

      return {
        session: {
          mode: 'work',
          isActive: true,
          endTimeMs: adjustedEndTimeMs,
          remainingSeconds: clampedSeconds,
          workCredited: session.workCredited,
          cycleComplete: false,
          lastLoggedMinutes: session.lastLoggedMinutes,
        },
        creditWorkMinutes: 0,
        sequenceCompleted: false,
        phaseChanged: false,
      };
    }

    // Work phase has expired
    const creditWorkMinutes = session.workCredited ? 0 : WORK_CREDIT_MINUTES;
    const breakEndTimeMs = effectiveEndTimeMs + SHORT_BREAK * 1000;
    const breakRemainingMs = breakEndTimeMs - nowMs;

    if (breakRemainingMs > 0) {
      const breakRemainingSeconds = Math.max(
        1,
        Math.min(SHORT_BREAK, Math.ceil(breakRemainingMs / 1000))
      );
      return {
        session: {
          mode: 'break',
          isActive: true,
          endTimeMs: breakEndTimeMs,
          remainingSeconds: breakRemainingSeconds,
          workCredited: true,
          cycleComplete: false,
          lastLoggedMinutes: WORK_CREDIT_MINUTES,
        },
        creditWorkMinutes,
        sequenceCompleted: false,
        phaseChanged: true,
      };
    }

    // Both work and break phases expired while hidden or offline
    return {
      session: {
        mode: 'work',
        isActive: false,
        endTimeMs: null,
        remainingSeconds: POMODORO_TIME,
        workCredited: true,
        cycleComplete: true,
        lastLoggedMinutes: WORK_CREDIT_MINUTES,
      },
      creditWorkMinutes,
      sequenceCompleted: true,
      phaseChanged: true,
    };
  }

  // Break mode
  if (rawRemainingMs > 0) {
    const rawRemainingSeconds = Math.ceil(rawRemainingMs / 1000);
    const clampedSeconds = Math.max(0, Math.min(totalDuration, rawRemainingSeconds));
    const adjustedEndTimeMs =
      rawRemainingSeconds > totalDuration ? nowMs + totalDuration * 1000 : effectiveEndTimeMs;

    return {
      session: {
        mode: 'break',
        isActive: true,
        endTimeMs: adjustedEndTimeMs,
        remainingSeconds: clampedSeconds,
        workCredited: true,
        cycleComplete: false,
        lastLoggedMinutes: session.lastLoggedMinutes,
      },
      creditWorkMinutes: 0,
      sequenceCompleted: false,
      phaseChanged: false,
    };
  }

  // Break phase expired -> enter Cycle Complete prompt without auto-completing task
  return {
    session: {
      mode: 'work',
      isActive: false,
      endTimeMs: null,
      remainingSeconds: POMODORO_TIME,
      workCredited: true,
      cycleComplete: true,
      lastLoggedMinutes: session.lastLoggedMinutes || WORK_CREDIT_MINUTES,
    },
    creditWorkMinutes: 0,
    sequenceCompleted: true,
    phaseChanged: true,
  };
};

export const applyTimerReconciliationToState = (
  state: AppState,
  nowMs: number = Date.now()
): { state: AppState; reconciled: ReconcileResult } => {
  const reconciled = reconcileTimerSession(state.timerSession, nowMs);

  let projects = state.projects;
  const activeTaskId = state.activeTaskId;
  let timerSession = reconciled.session;

  if (reconciled.creditWorkMinutes > 0 && activeTaskId) {
    projects = projects.map((p) => {
      if (!p.tasks.some((t) => t.id === activeTaskId)) return p;
      return {
        ...p,
        timeSpentMinutes: p.timeSpentMinutes + reconciled.creditWorkMinutes,
        tasks: p.tasks.map((t) =>
          t.id === activeTaskId
            ? { ...t, timeSpentMinutes: (t.timeSpentMinutes ?? 0) + reconciled.creditWorkMinutes }
            : t
        ),
      };
    });
  }

  // If sequence completed without an active task, reset cleanly instead of orphaned cycleComplete
  if (timerSession.cycleComplete && !activeTaskId) {
    timerSession = { ...DEFAULT_TIMER_SESSION };
  }

  return {
    state: {
      ...state,
      projects,
      timerSession,
    },
    reconciled,
  };
};

export const validateAndNormalizeAppState = (
  raw: unknown,
  nowMs: number = Date.now()
): AppState => {
  if (!isRecord(raw)) {
    return createDefaultAppState();
  }

  let projects: Project[] = Array.isArray(raw.projects)
    ? raw.projects.map(normalizeProject).filter((p): p is Project => p !== null)
    : [];

  if (projects.length === 0) {
    projects = [createDefaultProject()];
  }

  let activeProjectId: string | null =
    typeof raw.activeProjectId === 'string' ? raw.activeProjectId : null;
  let activeTaskId: string | null = typeof raw.activeTaskId === 'string' ? raw.activeTaskId : null;
  let currentView: ViewType = isValidViewType(raw.currentView) ? raw.currentView : 'kanban';
  let timerSession: TimerSession = normalizeTimerSession(raw.timerSession);

  // Validate activeProjectId against existing projects
  const hasValidActiveProject =
    activeProjectId !== null && projects.some((p) => p.id === activeProjectId);
  if (!hasValidActiveProject) {
    if (activeProjectId !== null) {
      currentView = 'kanban';
    }
    activeProjectId = projects[0].id;
  }

  // Validate activeTaskId against existing tasks
  if (activeTaskId !== null) {
    const taskExists = projects.some((p) => p.tasks.some((t) => t.id === activeTaskId));
    if (!taskExists) {
      activeTaskId = null;
      currentView = 'kanban';
      timerSession = { ...DEFAULT_TIMER_SESSION };
    }
  } else if (timerSession.cycleComplete) {
    timerSession = { ...DEFAULT_TIMER_SESSION };
  }

  const normalized: AppState = {
    version: APP_STATE_VERSION,
    projects,
    activeProjectId,
    activeTaskId,
    currentView,
    timerSession,
  };

  return applyTimerReconciliationToState(normalized, nowMs).state;
};

export const saveAppState = (state: AppState): boolean => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (e: unknown) {
    console.warn('Failed to persist Agildoro state to localStorage', e);
    return false;
  }
};

const readStorageJson = (key: string): { found: boolean; data: unknown } => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) {
      return { found: false, data: null };
    }
    const parsed = JSON.parse(raw) as unknown;
    return { found: true, data: parsed };
  } catch (e: unknown) {
    console.warn(`Failed to read or parse localStorage key "${key}"`, e);
    return { found: false, data: null };
  }
};

export const loadAppState = (nowMs: number = Date.now()): AppState => {
  const current = readStorageJson(STORAGE_KEY);
  if (current.found && isRecord(current.data)) {
    const state = validateAndNormalizeAppState(current.data, nowMs);
    saveAppState(state);
    return state;
  }

  // Migrate legacy focusloop_data_v3 records automatically on first load
  const legacy = readStorageJson(LEGACY_STORAGE_KEY);
  if (legacy.found && isRecord(legacy.data)) {
    const migrated = validateAndNormalizeAppState(legacy.data, nowMs);
    saveAppState(migrated);
    return migrated;
  }

  const initial = createDefaultAppState();
  saveAppState(initial);
  return initial;
};
