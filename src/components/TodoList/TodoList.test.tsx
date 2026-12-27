import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import type { Todo } from '../../types/todo'
import { TodoList } from './TodoList'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}))

vi.mock('@dnd-kit/core', () => ({
  DndContext: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  closestCenter: vi.fn(),
}))

vi.mock('@dnd-kit/sortable', () => ({
  SortableContext: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  verticalListSortingStrategy: vi.fn(),
}))

vi.mock('../TodoItem/TodoItem', () => ({
  TodoItem: ({ todo, showTodayLabel }: { todo: Todo; showTodayLabel?: boolean }) => (
    <div data-testid="todo-item">
      {todo.id}
      {showTodayLabel && todo.isToday ? ' Today' : ''}
    </div>
  ),
}))

function makeTodo(overrides: Partial<Todo> & Pick<Todo, 'id'>): Todo {
  return {
    task: overrides.id,
    project: 'Work',
    completed: false,
    order: 0,
    createdAt: new Date(2024, 0, 1),
    updatedAt: new Date(2024, 0, 1),
    completedAt: null,
    ...overrides,
  }
}

function visibleTodoIds(): string[] {
  return screen.getAllByTestId('todo-item').map((item) => item.textContent ?? '')
}

describe('TodoList', () => {
  it('switches views with pressed states and filters both sections by view and project', () => {
    const now = new Date()
    const todos = [
      makeTodo({ id: 'today-open', isToday: true }),
      makeTodo({ id: 'other-open', isToday: false }),
      makeTodo({
        id: 'today-completed',
        completed: true,
        completedAt: now,
        isToday: true,
      }),
      makeTodo({
        id: 'completed-not-today',
        completed: true,
        completedAt: now,
        isToday: false,
      }),
      makeTodo({
        id: 'completed-yesterday',
        completed: true,
        completedAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
        isToday: true,
      }),
      makeTodo({ id: 'other-project', project: 'Personal', isToday: true }),
    ]
    const onViewChange = vi.fn()
    const { rerender } = render(
      <TodoList
        todos={todos}
        view="today"
        onViewChange={onViewChange}
        selectedFilter="Work"
        onToggleComplete={vi.fn()}
        onToggleToday={vi.fn()}
        onDelete={vi.fn()}
        onUpdateTask={vi.fn()}
        onOpenTimeSession={vi.fn()}
        onReorder={vi.fn()}
        syncVersion={0}
      />,
    )

    expect(screen.getByRole('button', { name: 'Today' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'ToDo' })).toHaveAttribute('aria-pressed', 'false')
    expect(visibleTodoIds()).toEqual(['today-open', 'today-completed'])

    fireEvent.click(screen.getByRole('button', { name: 'ToDo' }))
    expect(onViewChange).toHaveBeenCalledWith('todo')

    rerender(
      <TodoList
        todos={todos}
        view="todo"
        onViewChange={onViewChange}
        selectedFilter="Work"
        onToggleComplete={vi.fn()}
        onToggleToday={vi.fn()}
        onDelete={vi.fn()}
        onUpdateTask={vi.fn()}
        onOpenTimeSession={vi.fn()}
        onReorder={vi.fn()}
        syncVersion={0}
      />,
    )

    expect(visibleTodoIds()).toEqual([
      'today-open Today',
      'other-open',
      'today-completed',
      'completed-not-today',
    ])

    rerender(
      <TodoList
        todos={todos}
        view="todo"
        onViewChange={onViewChange}
        selectedFilter="Personal"
        onToggleComplete={vi.fn()}
        onToggleToday={vi.fn()}
        onDelete={vi.fn()}
        onUpdateTask={vi.fn()}
        onOpenTimeSession={vi.fn()}
        onReorder={vi.fn()}
        syncVersion={0}
      />,
    )
    expect(visibleTodoIds()).toEqual(['other-project Today'])
  })

  it('shows guidance when Today has no incomplete or completed tasks', () => {
    render(
      <TodoList
        todos={[]}
        view="today"
        onViewChange={vi.fn()}
        selectedFilter="all"
        onToggleComplete={vi.fn()}
        onToggleToday={vi.fn()}
        onDelete={vi.fn()}
        onUpdateTask={vi.fn()}
        onOpenTimeSession={vi.fn()}
        onReorder={vi.fn()}
        syncVersion={0}
      />,
    )

    expect(screen.getByText('todoList.emptyToday')).toBeInTheDocument()
  })
})
