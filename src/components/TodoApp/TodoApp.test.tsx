import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TodoView } from '../../types/todo'
import { TodoApp } from './TodoApp'

const { addTodo } = vi.hoisted(() => ({
  addTodo: vi.fn(async () => undefined),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'ja', changeLanguage: vi.fn() },
  }),
}))

vi.mock('../../hooks/useTheme', () => ({ useTheme: vi.fn() }))

vi.mock('../../hooks/useTodos', () => ({
  useTodos: () => ({
    todos: [],
    deletedStack: [],
    addTodo,
    toggleComplete: vi.fn(async () => undefined),
    toggleToday: vi.fn(async () => undefined),
    deleteTodo: vi.fn(async () => undefined),
    undoDelete: vi.fn(async () => undefined),
    dismissDelete: vi.fn(),
    updateTask: vi.fn(async () => undefined),
    reorder: vi.fn(async () => undefined),
    clearCompleted: vi.fn(async () => undefined),
  }),
}))

vi.mock('../../sync/providers/GoogleDriveProvider', () => ({
  GoogleDriveProvider: class {
    isAuthenticated() {
      return false
    }
  },
}))

vi.mock('../../sync/syncManager', () => ({
  syncToDrive: vi.fn(),
  syncFromDrive: vi.fn(),
}))

vi.mock('lodash/debounce', () => ({
  default: (callback: () => void) => callback,
}))

vi.mock('../TodoInput/TodoInput.tsx', () => ({
  TodoInput: ({ onAdd }: { onAdd: (task: string) => void }) => (
    <button type="button" onClick={() => onAdd('New task')}>Add task</button>
  ),
}))

vi.mock('../TodoList/TodoList', () => ({
  TodoList: ({
    view,
    onViewChange,
  }: {
    view: TodoView
    onViewChange: (view: TodoView) => void
  }) => (
    <div>
      <span data-testid="todo-view">{view}</span>
      <button type="button" onClick={() => onViewChange('today')}>Today view</button>
      <button type="button" onClick={() => onViewChange('todo')}>ToDo view</button>
    </div>
  ),
}))

vi.mock('../ProjectFilter/ProjectFilter.tsx', () => ({ ProjectFilter: () => null }))
vi.mock('../UndoToast/UndoToast', () => ({ UndoToast: () => null }))
vi.mock('../WeeklyReport/WeeklyReport', () => ({ WeeklyReport: () => null }))
vi.mock('../Settings/Settings', () => ({ Settings: () => null }))
vi.mock('../TimeSessionModal/TimeSessionModal', () => ({ TimeSessionModal: () => null }))

describe('TodoApp view selection', () => {
  beforeEach(() => {
    localStorage.clear()
    addTodo.mockClear()
  })

  it('defaults to ToDo, persists view changes, and marks new Today tasks', () => {
    render(<TodoApp />)

    expect(screen.getByTestId('todo-view')).toHaveTextContent('todo')
    expect(localStorage.getItem('todo_view')).toBe('todo')

    fireEvent.click(screen.getByRole('button', { name: 'Today view' }))
    expect(screen.getByTestId('todo-view')).toHaveTextContent('today')
    expect(localStorage.getItem('todo_view')).toBe('today')

    fireEvent.click(screen.getByRole('button', { name: 'Add task' }))
    expect(addTodo).toHaveBeenCalledWith('New task', true)
  })

  it('restores the saved view and creates ordinary ToDo tasks in that view', () => {
    localStorage.setItem('todo_view', 'today')
    render(<TodoApp />)

    expect(screen.getByTestId('todo-view')).toHaveTextContent('today')
    fireEvent.click(screen.getByRole('button', { name: 'ToDo view' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add task' }))

    expect(localStorage.getItem('todo_view')).toBe('todo')
    expect(addTodo).toHaveBeenCalledWith('New task', false)
  })
})
