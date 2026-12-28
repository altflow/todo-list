import Dexie, { type Table } from 'dexie'
import type { Todo, StorageAdapter } from '../types/todo'

export interface TimeSession {
  id?: number
  taskId: string | number
  startedAt: Date
  endedAt: Date
  note?: string
  createdAt: Date
  updatedAt: Date
}

export interface TaskDeletion {
  id: string
  deletedAt: Date
}

class TodoDatabase extends Dexie {
  tasks!: Table<Todo>
  todos!: Table<Todo>
  timeSessions!: Table<TimeSession>
  taskDeletions!: Table<TaskDeletion>

  constructor() {
    super('TodoDB')

    this.version(3)
      .stores({
        tasks: '++id, project, completed, completedAt, order, updatedAt',
        timeSessions: '++id, taskId, startedAt, updatedAt',
      })
      .upgrade(async (tx) => {
        const now = new Date()

        await tx.table('tasks').toCollection().modify((task: Todo & { updatedAt?: Date }) => {
          task.updatedAt = task.updatedAt ?? now
        })

        await tx.table('timeSessions').toCollection().modify((session: TimeSession & { updatedAt?: Date }) => {
          session.updatedAt = session.updatedAt ?? now
        })
      })

    this.version(4).stores({
      tasks: '++id, project, completed, completedAt, order, updatedAt',
      timeSessions: '++id, taskId, startedAt, updatedAt',
      taskDeletions: 'id, deletedAt',
    })

    this.tasks = this.table('tasks')
    this.todos = this.table('tasks')
    this.timeSessions = this.table('timeSessions')
    this.taskDeletions = this.table('taskDeletions')
  }
}

export const db = new TodoDatabase()

class DexieStorageAdapter implements StorageAdapter {
  async getAll(): Promise<Todo[]> {
    return await db.tasks.orderBy('order').toArray()
  }

  async getCompletedByDateRange(start: Date, end: Date): Promise<Todo[]> {
    return await db.tasks.where('completedAt').between(start, end, true, true).toArray()
  }

  async add(todo: Todo): Promise<void> {
    await db.transaction('rw', db.tasks, db.taskDeletions, async () => {
      await db.tasks.add({ ...todo, updatedAt: todo.updatedAt ?? new Date() })
      await db.taskDeletions.delete(todo.id)
    })
  }

  async restore(todo: Todo): Promise<Todo> {
    return await db.transaction('rw', db.tasks, db.taskDeletions, async () => {
      const deletion = await db.taskDeletions.get(todo.id)
      const updatedAt = new Date(Math.max(
        Date.now(),
        (deletion?.deletedAt.getTime() ?? 0) + 1,
        todo.updatedAt.getTime() + 1,
      ))
      const restoredTodo = { ...todo, updatedAt }

      await db.tasks.put(restoredTodo)
      await db.taskDeletions.delete(todo.id)

      return restoredTodo
    })
  }

  async update(todo: Todo): Promise<void> {
    await db.tasks.put({ ...todo, updatedAt: todo.updatedAt ?? new Date() })
  }

  async remove(id: string): Promise<void> {
    await db.transaction('rw', db.tasks, db.taskDeletions, async () => {
      const todo = await db.tasks.get(id)
      const deletedAt = new Date(Math.max(Date.now(), (todo?.updatedAt.getTime() ?? 0) + 1))

      await db.tasks.delete(id)
      await db.taskDeletions.put({ id, deletedAt })
    })
  }

  async bulkUpdate(todos: Todo[]): Promise<void> {
    await db.transaction('rw', db.tasks, async () => {
      await db.tasks.bulkPut(todos.map((todo) => ({ ...todo, updatedAt: todo.updatedAt ?? new Date() })))
    })
  }
}

export const storageAdapter = new DexieStorageAdapter()
