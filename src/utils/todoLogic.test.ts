import { describe, expect, it } from 'vitest'
import { createTodo, isCompletedToday, parseProject, reorderTodos, toggleToday } from './todoLogic'
import type { Todo } from '../types/todo'

describe('parseProject', () => {
  it('parses project and task from ProjectName: タスク名', () => {
    expect(parseProject('ProjectName: タスク名')).toEqual({
      project: 'ProjectName',
      task: 'タスク名',
    })
  })

  it('returns null project for task only', () => {
    expect(parseProject('タスク名のみ')).toEqual({
      project: null,
      task: 'タスク名のみ',
    })
  })

  it('trims spaces around project and task', () => {
    expect(parseProject('  Project  :  タスク  ')).toEqual({
      project: 'Project',
      task: 'タスク',
    })
  })

  it('does not detect URL as project', () => {
    expect(parseProject('http://example.com')).toEqual({
      project: null,
      task: 'http://example.com',
    })
  })

  it('returns null project when colon is followed by nothing', () => {
    expect(parseProject('Project: ')).toEqual({
      project: null,
      task: 'Project: ',
    })
  })

  it('returns null project when project name is empty', () => {
    expect(parseProject(': タスク名')).toEqual({
      project: null,
      task: ': タスク名',
    })
  })
})

describe('createTodo', () => {
  it('creates a todo with correct default fields', () => {
    const todo = createTodo('タスク', 2)

    expect(todo.id).toEqual(expect.any(String))
    expect(todo.task).toBe('タスク')
    expect(todo.project).toBeNull()
    expect(todo.completed).toBe(false)
    expect(todo.completedAt).toBeNull()
    expect(todo.order).toBe(2)
    expect(todo.createdAt).toBeInstanceOf(Date)
    expect(todo.updatedAt).toBeInstanceOf(Date)
    expect(todo.isToday).toBe(false)
  })

  it('creates a todo marked for today when requested', () => {
    const todo = createTodo('タスク', 2, true)

    expect(todo.isToday).toBe(true)
  })

  it('parses project when task string contains Project: タスク', () => {
    const todo = createTodo('Project: タスク', 1)

    expect(todo.project).toBe('Project')
    expect(todo.task).toBe('タスク')
  })

  it('returns null project for tasks without project prefix', () => {
    const todo = createTodo('タスクのみ', 3)

    expect(todo.project).toBeNull()
    expect(todo.task).toBe('タスクのみ')
  })
})

describe('toggleToday', () => {
  it('toggles isToday and updates updatedAt to the supplied time', () => {
    const now = new Date(2024, 0, 1, 12)
    const todo: Todo = {
      id: 'todo-1',
      task: 'task',
      project: null,
      completed: false,
      order: 0,
      createdAt: new Date(2024, 0, 1),
      updatedAt: new Date(2023, 11, 31),
      completedAt: null,
    }

    const updatedTodo = toggleToday(todo, now)

    expect(updatedTodo.isToday).toBe(true)
    expect(updatedTodo.updatedAt).toBe(now)
    expect(todo.isToday).toBeUndefined()
    expect(todo.updatedAt).not.toBe(now)
  })
})

describe('isCompletedToday', () => {
  const now = new Date(2024, 0, 2, 12)

  it('returns true for a completed todo completed on the same local day', () => {
    const todo: Todo = {
      id: 'todo-1',
      task: 'task',
      project: null,
      completed: true,
      order: 0,
      createdAt: new Date(2024, 0, 1),
      updatedAt: new Date(2024, 0, 2),
      completedAt: new Date(2024, 0, 2, 0, 1),
    }

    expect(isCompletedToday(todo, now)).toBe(true)
  })

  it('stops treating a completion as today immediately after local midnight', () => {
    const todo: Todo = {
      id: 'todo-1',
      task: 'task',
      project: null,
      completed: true,
      order: 0,
      createdAt: new Date(2024, 0, 1),
      updatedAt: new Date(2024, 0, 1, 23, 59),
      completedAt: new Date(2024, 0, 1, 23, 59),
    }

    expect(isCompletedToday(todo, new Date(2024, 0, 1, 23, 59, 59))).toBe(true)
    expect(isCompletedToday(todo, new Date(2024, 0, 2, 0, 0))).toBe(false)
  })

  it('returns false for incomplete todos or todos completed on another local day', () => {
    const todo: Todo = {
      id: 'todo-1',
      task: 'task',
      project: null,
      completed: false,
      order: 0,
      createdAt: new Date(2024, 0, 1),
      updatedAt: new Date(2024, 0, 2),
      completedAt: new Date(2024, 0, 2),
    }

    expect(isCompletedToday(todo, now)).toBe(false)
    expect(isCompletedToday({ ...todo, completed: true, completedAt: new Date(2024, 0, 1, 23, 59) }, now)).toBe(false)
  })

  it('returns false when a completed todo has no completedAt timestamp', () => {
    const todo: Todo = {
      id: 'todo-1',
      task: 'task',
      project: null,
      completed: true,
      order: 0,
      createdAt: new Date(2024, 0, 1),
      updatedAt: new Date(2024, 0, 2),
      completedAt: null,
    }

    expect(isCompletedToday(todo, now)).toBe(false)
  })
})

describe('reorderTodos', () => {
  const todos: Todo[] = [
    { id: 'todo-0', task: 'task0', project: null, completed: false, order: 0, createdAt: new Date(), updatedAt: new Date(), completedAt: null },
    { id: 'todo-1', task: 'task1', project: null, completed: false, order: 1, createdAt: new Date(), updatedAt: new Date(), completedAt: null },
    { id: 'todo-2', task: 'task2', project: null, completed: false, order: 2, createdAt: new Date(), updatedAt: new Date(), completedAt: null },
    { id: 'todo-3', task: 'task3', project: null, completed: false, order: 3, createdAt: new Date(), updatedAt: new Date(), completedAt: null },
  ]

  it('moves the first item to the end and reassigns order values', () => {
    const result = reorderTodos(todos, 'todo-0', 'todo-3')

    expect(result.map((todo) => todo.id)).toEqual(['todo-1', 'todo-2', 'todo-3', 'todo-0'])
    expect(result.map((todo) => todo.order)).toEqual([0, 1, 2, 3])
    expect(result.every((todo) => todo.orderUpdatedAt instanceof Date)).toBe(true)
    expect(result.map((todo) => todo.updatedAt)).toEqual(todos.map((todo) => todo.updatedAt))
  })

  it('moves the last item to the start and reassigns order values', () => {
    const result = reorderTodos(todos, 'todo-3', 'todo-0')

    expect(result.map((todo) => todo.id)).toEqual(['todo-3', 'todo-0', 'todo-1', 'todo-2'])
    expect(result.map((todo) => todo.order)).toEqual([0, 1, 2, 3])
  })

  it('returns the original todos when activeId does not exist', () => {
    const result = reorderTodos(todos, 'missing-id', 'todo-2')

    expect(result).toBe(todos)
  })

  it('returns the original todos when overId does not exist', () => {
    const result = reorderTodos(todos, 'todo-1', 'missing-id')

    expect(result).toBe(todos)
  })

  it('returns the original todos when the item is dropped in its current position', () => {
    const result = reorderTodos(todos, 'todo-1', 'todo-1')

    expect(result).toBe(todos)
  })

  it('preserves the relative order of todos hidden from the Today view', () => {
    const todos: Todo[] = [
      { id: 'today-1', task: 'today 1', project: null, completed: false, isToday: true, order: 0, createdAt: new Date(), updatedAt: new Date(), completedAt: null },
      { id: 'hidden-1', task: 'hidden 1', project: null, completed: false, isToday: false, order: 1, createdAt: new Date(), updatedAt: new Date(), completedAt: null },
      { id: 'today-2', task: 'today 2', project: null, completed: false, isToday: true, order: 2, createdAt: new Date(), updatedAt: new Date(), completedAt: null },
      { id: 'hidden-2', task: 'hidden 2', project: null, completed: false, isToday: false, order: 3, createdAt: new Date(), updatedAt: new Date(), completedAt: null },
      { id: 'today-3', task: 'today 3', project: null, completed: false, isToday: true, order: 4, createdAt: new Date(), updatedAt: new Date(), completedAt: null },
    ]

    const result = reorderTodos(todos, 'today-1', 'today-3')

    expect(result.filter((todo) => todo.isToday).map((todo) => todo.id)).toEqual([
      'today-2',
      'today-3',
      'today-1',
    ])
    expect(result.filter((todo) => !todo.isToday).map((todo) => todo.id)).toEqual([
      'hidden-1',
      'hidden-2',
    ])
  })
})
