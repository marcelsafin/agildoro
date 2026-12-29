import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from '../App';
import { AppState, Project } from '../types';

const STORAGE_KEY = 'focusloop_data_v3';

function seedProject(project: Project) {
  const state: AppState = { projects: [project] };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function getColumnCardTitles(columnHeading: string): string[] {
  const heading = screen.getByRole('heading', { name: columnHeading });
  const column = heading.closest('div')?.parentElement;
  if (!column) return [];
  const paragraphs = Array.from(column.querySelectorAll('p'));
  return paragraphs.map((p) => p.textContent ?? '');
}

describe('Kanban keyboard and single-pointer move controls', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('adds a new task in To Do, moves it to Active by keyboard, and starts a Focus session', async () => {
    const user = userEvent.setup();
    seedProject({
      id: 'proj-1',
      title: 'Sprint Board',
      totalTimeMinutes: 120,
      timeSpentMinutes: 0,
      tasks: [],
    });

    render(<App />);

    // Add a new task in To Do
    const addTaskButton = await screen.findByRole('button', { name: '+ Add Task' });
    await user.click(addTaskButton);
    await user.type(screen.getByPlaceholderText('Task title...'), 'Write docs{enter}');

    expect(getColumnCardTitles('To Do')).toEqual(['Write docs']);
    expect(screen.queryByRole('button', { name: 'Focus' })).not.toBeInTheDocument();

    // Move left is disabled in To Do, move right to Active is enabled
    const moveLeft = screen.getByRole('button', { name: 'Move "Write docs" left' });
    const moveRight = screen.getByRole('button', { name: 'Move "Write docs" to Active' });
    expect(moveLeft).toBeDisabled();
    expect(moveRight).toBeEnabled();

    // Activate Move Right using keyboard Enter
    moveRight.focus();
    await user.keyboard('{Enter}');

    // Card moved to Active, live region announced it, and focus stayed on Move Right (now to Done)
    expect(getColumnCardTitles('To Do')).toEqual([]);
    expect(getColumnCardTitles('Active')).toEqual(['Write docs']);
    expect(screen.getByRole('status')).toHaveTextContent('Moved "Write docs" to Active');
    expect(screen.getByRole('button', { name: 'Move "Write docs" to Done' })).toHaveFocus();

    // Focus button is now available in Active and starts a Focus session
    const focusButton = screen.getByRole('button', { name: 'Focus' });
    focusButton.focus();
    await user.keyboard('{Enter}');

    // Timer view opens for the active task
    expect(await screen.findByText('Focusing')).toBeInTheDocument();
    expect(screen.getByText('Write docs')).toBeInTheDocument();
  });

  it('reorders cards up and down reliably, enforces boundary disabled states, and restores focus', async () => {
    const user = userEvent.setup();
    seedProject({
      id: 'proj-2',
      title: 'Reorder Board',
      totalTimeMinutes: 120,
      timeSpentMinutes: 0,
      tasks: [
        { id: 't1', title: 'Alpha', status: 'todo', createdAt: 1, subtasks: [] },
        { id: 't2', title: 'Beta', status: 'todo', createdAt: 2, subtasks: [] },
        { id: 't3', title: 'Gamma', status: 'todo', createdAt: 3, subtasks: [] },
      ],
    });

    render(<App />);
    await screen.findByText('Alpha');

    // Verify boundary disabled states in To Do
    expect(screen.getByRole('button', { name: 'Move "Alpha" up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move "Alpha" down' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Move "Gamma" up' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Move "Gamma" down' })).toBeDisabled();

    // Move Alpha down one slot by single pointer click
    await user.click(screen.getByRole('button', { name: 'Move "Alpha" down' }));
    expect(getColumnCardTitles('To Do')).toEqual(['Beta', 'Alpha', 'Gamma']);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Moved "Alpha" down in To Do to position 2 of 3'
    );
    expect(screen.getByRole('button', { name: 'Move "Alpha" down' })).toHaveFocus();

    // Move Alpha down again to last position -> Move Down becomes disabled so focus falls back to Move Up
    await user.keyboard(' ');
    expect(getColumnCardTitles('To Do')).toEqual(['Beta', 'Gamma', 'Alpha']);
    expect(screen.getByRole('button', { name: 'Move "Alpha" down' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move "Alpha" up' })).toHaveFocus();

    // Move Alpha back up one slot by keyboard
    await user.keyboard('{Enter}');
    expect(getColumnCardTitles('To Do')).toEqual(['Beta', 'Alpha', 'Gamma']);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Moved "Alpha" up in To Do to position 2 of 3'
    );
    expect(screen.getByRole('button', { name: 'Move "Alpha" up' })).toHaveFocus();
  });

  it('appends moved cards to the end of the target column and falls back focus at column boundaries', async () => {
    const user = userEvent.setup();
    seedProject({
      id: 'proj-3',
      title: 'Column Order Board',
      totalTimeMinutes: 120,
      timeSpentMinutes: 0,
      tasks: [
        { id: 't1', title: 'First Active', status: 'in-progress', createdAt: 1, subtasks: [] },
        { id: 't2', title: 'Second Active', status: 'in-progress', createdAt: 2, subtasks: [] },
        { id: 't3', title: 'Incoming Task', status: 'todo', createdAt: 3, subtasks: [] },
      ],
    });

    render(<App />);
    await screen.findByText('Incoming Task');

    // Move Incoming Task from To Do to Active -> should append after Second Active
    await user.click(screen.getByRole('button', { name: 'Move "Incoming Task" to Active' }));
    expect(getColumnCardTitles('Active')).toEqual([
      'First Active',
      'Second Active',
      'Incoming Task',
    ]);

    // Move Incoming Task from Active to Done -> Move Right becomes disabled, focus falls back to Move Left
    await user.click(screen.getByRole('button', { name: 'Move "Incoming Task" to Done' }));
    expect(getColumnCardTitles('Done')).toEqual(['Incoming Task']);
    expect(screen.getByRole('button', { name: 'Move "Incoming Task" right' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move "Incoming Task" to Active' })).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Moved "Incoming Task" to Done');
  });

  it('resets the active timer and clears activeTaskId when moving an active focus task to Done', async () => {
    const user = userEvent.setup();
    seedProject({
      id: 'proj-4',
      title: 'Focus Board',
      totalTimeMinutes: 120,
      timeSpentMinutes: 0,
      tasks: [
        { id: 't1', title: 'Deep Work', status: 'in-progress', createdAt: 1, subtasks: [] },
        { id: 't2', title: 'Other Task', status: 'in-progress', createdAt: 2, subtasks: [] },
      ],
    });

    render(<App />);
    await screen.findByText('Deep Work');

    // Start Focus on Deep Work
    const deepWorkGroup = screen.getByRole('group', { name: 'Move Deep Work' });
    const deepWorkCard = deepWorkGroup.closest('div')?.parentElement;
    expect(deepWorkCard).not.toBeNull();
    const focusBtn = within(deepWorkCard as HTMLElement).getByRole('button', { name: /Focus/i });
    await user.click(focusBtn);

    // Return to Kanban board via Close (timer remains active with MiniTimer overlay)
    const closeBtn = await screen.findByTitle('Back to board');
    await user.click(closeBtn);

    // MiniTimer is visible and Other Task's Focus button is disabled while Deep Work is active
    expect(await screen.findByText('25:00')).toBeInTheDocument();
    const otherGroup = screen.getByRole('group', { name: 'Move Other Task' });
    const otherCard = otherGroup.closest('div')?.parentElement;
    expect(within(otherCard as HTMLElement).getByRole('button', { name: /Focus/i })).toBeDisabled();

    // Move Deep Work to Done via button control
    await user.click(screen.getByRole('button', { name: 'Move "Deep Work" to Done' }));

    // Active timer is reset (MiniTimer gone) and activeTaskId is cleared (Other Task Focus re-enabled)
    expect(getColumnCardTitles('Done')).toEqual(['Deep Work']);
    expect(screen.queryByText('25:00')).not.toBeInTheDocument();
    expect(within(otherCard as HTMLElement).getByRole('button', { name: /Focus/i })).toBeEnabled();
  });
});
