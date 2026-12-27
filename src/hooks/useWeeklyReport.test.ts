import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { groupByProject } from '../utils/weeklyReportLogic'
import { useWeeklyReport } from './useWeeklyReport'
import type { Todo } from '../types/todo'
import type { TimeSession } from '../db/database'

const { getCompletedByDateRange, getSessions } = vi.hoisted(() => ({
  getCompletedByDateRange: vi.fn(),
  getSessions: vi.fn(),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ i18n: { language: 'en' } }),
}))

vi.mock('../db/database', () => ({
  db: {
    timeSessions: {
      where: vi.fn(() => ({
        between: vi.fn(() => ({
          toArray: getSessions,
        })),
      })),
    },
  },
  storageAdapter: {
    getCompletedByDateRange,
  },
}))

const makeTodo = (overrides: Partial<Todo>): Todo => ({
  id: 'test-id',
  task: 'テストタスク',
  completed: true,
  project: null,
  order: 0,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  completedAt: new Date('2024-01-08'),
  ...overrides,
})

const makeSession = (overrides: Partial<TimeSession>): TimeSession => ({
  taskId: 'test-id',
  startedAt: new Date('2024-01-08T10:00:00'),
  endedAt: new Date('2024-01-08T10:30:00'),
  createdAt: new Date('2024-01-08T10:00:00'),
  updatedAt: new Date('2024-01-08T10:00:00'),
  ...overrides,
})

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })

  return { promise, resolve }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('groupByProject', () => {
  it('groups todos by project name when project is specified', () => {
    const todos = [
      makeTodo({ id: '1', project: 'Work', completedAt: new Date('2024-01-08T10:00:00') }),
      makeTodo({ id: '2', project: 'Work', completedAt: new Date('2024-01-08T11:00:00') }),
      makeTodo({ id: '3', project: 'Personal', completedAt: new Date('2024-01-08T12:00:00') }),
    ]

    const result = groupByProject(todos)

    expect(result).toHaveLength(2)
    expect(result[0].project).toBe('Personal')
    expect(result[0].tasks).toHaveLength(1)
    expect(result[1].project).toBe('Work')
    expect(result[1].tasks).toHaveLength(2)
  })

  it('groups null project as "General"', () => {
    const todos = [
      makeTodo({ id: '1', project: null, completedAt: new Date('2024-01-08T10:00:00') }),
      makeTodo({ id: '2', project: null, completedAt: new Date('2024-01-08T11:00:00') }),
    ]

    const result = groupByProject(todos)

    expect(result).toHaveLength(1)
    expect(result[0].project).toBe('General')
    expect(result[0].tasks).toHaveLength(2)
  })

  it('sorts multiple projects in alphabetical order', () => {
    const todos = [
      makeTodo({ id: '1', project: 'Zebra', completedAt: new Date('2024-01-08T10:00:00') }),
      makeTodo({ id: '2', project: 'Apple', completedAt: new Date('2024-01-08T11:00:00') }),
      makeTodo({ id: '3', project: 'Mango', completedAt: new Date('2024-01-08T12:00:00') }),
    ]

    const result = groupByProject(todos)

    expect(result).toHaveLength(3)
    expect(result[0].project).toBe('Apple')
    expect(result[1].project).toBe('Mango')
    expect(result[2].project).toBe('Zebra')
  })

  it('places General group at the end', () => {
    const todos = [
      makeTodo({ id: '1', project: 'Work', completedAt: new Date('2024-01-08T10:00:00') }),
      makeTodo({ id: '2', project: null, completedAt: new Date('2024-01-08T11:00:00') }),
      makeTodo({ id: '3', project: 'Personal', completedAt: new Date('2024-01-08T12:00:00') }),
    ]

    const result = groupByProject(todos)

    expect(result).toHaveLength(3)
    expect(result[0].project).toBe('Personal')
    expect(result[1].project).toBe('Work')
    expect(result[2].project).toBe('General')
  })

  it('sorts tasks within a group by completedAt in ascending order', () => {
    const todos = [
      makeTodo({ id: '1', project: 'Work', completedAt: new Date('2024-01-08T15:00:00') }),
      makeTodo({ id: '2', project: 'Work', completedAt: new Date('2024-01-08T10:00:00') }),
      makeTodo({ id: '3', project: 'Work', completedAt: new Date('2024-01-08T12:00:00') }),
    ]

    const result = groupByProject(todos)

    expect(result).toHaveLength(1)
    expect(result[0].tasks).toHaveLength(3)
    expect(result[0].tasks[0].completedAt).toEqual(new Date('2024-01-08T10:00:00'))
    expect(result[0].tasks[1].completedAt).toEqual(new Date('2024-01-08T12:00:00'))
    expect(result[0].tasks[2].completedAt).toEqual(new Date('2024-01-08T15:00:00'))
  })

  it('aggregates task and project time from weekly time sessions', () => {
    const todos = [
      makeTodo({ id: '1', project: 'Work', completedAt: new Date('2024-01-08T10:00:00') }),
      makeTodo({ id: '2', project: 'Work', completedAt: new Date('2024-01-08T11:00:00') }),
      makeTodo({ id: '3', project: null, completedAt: new Date('2024-01-08T12:00:00') }),
    ]

    const sessions = [
      makeSession({ taskId: '1', startedAt: new Date('2024-01-08T10:00:00'), endedAt: new Date('2024-01-08T10:45:00') }),
      makeSession({ taskId: '1', startedAt: new Date('2024-01-08T11:00:00'), endedAt: new Date('2024-01-08T11:30:00') }),
      makeSession({ taskId: '2', startedAt: new Date('2024-01-08T12:00:00'), endedAt: new Date('2024-01-08T12:20:00') }),
    ]

    const result = groupByProject(todos, sessions)

    expect(result).toHaveLength(2)
    expect(result[0].project).toBe('Work')
    expect(result[0].tasks[0].totalMinutes).toBe(75)
    expect(result[0].tasks[1].totalMinutes).toBe(20)
    expect(result[0].totalMinutes).toBe(95)
    expect(result[1].project).toBe('General')
    expect(result[1].tasks[0].totalMinutes).toBe(0)
    expect(result[1].totalMinutes).toBe(0)
  })

  it('returns empty array when given empty array', () => {
    const result = groupByProject([])

    expect(result).toEqual([])
  })
})

describe('useWeeklyReport', () => {
  it('shows loading after a week change and ignores a stale result', async () => {
    const firstWeek = deferred<Todo[]>()
    const nextWeek = deferred<Todo[]>()
    getCompletedByDateRange.mockReturnValueOnce(firstWeek.promise).mockReturnValueOnce(nextWeek.promise)
    getSessions.mockResolvedValue([])

    const { result } = renderHook(() => useWeeklyReport())

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(getCompletedByDateRange).toHaveBeenCalledTimes(1))

    act(() => result.current.nextWeek())

    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(getCompletedByDateRange).toHaveBeenCalledTimes(2))

    await act(async () => {
      nextWeek.resolve([makeTodo({ id: 'new-week', project: 'New week' })])
      await nextWeek.promise
    })

    await waitFor(() => expect(result.current.weeklyReport[0]?.project).toBe('New week'))

    await act(async () => {
      firstWeek.resolve([makeTodo({ id: 'old-week', project: 'Old week' })])
      await firstWeek.promise
    })

    expect(result.current.weeklyReport[0]?.project).toBe('New week')
    expect(result.current.isLoading).toBe(false)
  })
})
