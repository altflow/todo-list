import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Todo } from '../../types/todo'
import { TodoItem } from './TodoItem'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

vi.mock('../../hooks/useTimeSessions', () => ({
  useTimeSessions: () => ({ totalMinutes: 0 }),
  formatDuration: vi.fn(),
}))

vi.mock('@dnd-kit/sortable', () => ({
  useSortable: () => ({
    attributes: {},
    listeners: {},
    setNodeRef: vi.fn(),
    transform: null,
    transition: undefined,
    isDragging: false,
  }),
}))

vi.mock('@dnd-kit/utilities', () => ({
  CSS: { Transform: { toString: vi.fn() } },
}))

describe('TodoItem', () => {
  it('does not offer the today action for completed todos', () => {
    const todo: Todo = {
      id: 'completed-task',
      task: 'Completed task',
      project: null,
      completed: true,
      order: 0,
      createdAt: new Date(2024, 0, 1),
      updatedAt: new Date(2024, 0, 1),
      completedAt: new Date(2024, 0, 1),
      isToday: true,
    }

    render(
      <TodoItem
        todo={todo}
        onToggleComplete={vi.fn()}
        onToggleToday={vi.fn()}
        onDelete={vi.fn()}
        onUpdateTask={vi.fn()}
        onOpenTimeSession={vi.fn()}
        syncVersion={0}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'todoItem.actionsMenuButton' }))

    expect(screen.queryByRole('menuitem', { name: 'todoItem.doTodayButton' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'todoItem.somedayButton' })).not.toBeInTheDocument()
  })

  it('shows the Today label only when requested for a marked todo', () => {
    const todo: Todo = {
      id: 'today-task',
      task: 'Today task',
      project: null,
      completed: false,
      order: 0,
      createdAt: new Date(2024, 0, 1),
      updatedAt: new Date(2024, 0, 1),
      completedAt: null,
      isToday: true,
    }

    const props = {
      todo,
      onToggleComplete: vi.fn(),
      onToggleToday: vi.fn(),
      onDelete: vi.fn(),
      onUpdateTask: vi.fn(),
      onOpenTimeSession: vi.fn(),
      syncVersion: 0,
    }
    const { rerender } = render(<TodoItem {...props} showTodayLabel />)

    expect(screen.getByText('todoItem.todayLabel')).toBeInTheDocument()

    rerender(<TodoItem {...props} showTodayLabel={false} />)

    expect(screen.queryByText('todoItem.todayLabel')).not.toBeInTheDocument()
  })
})
