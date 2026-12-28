import { db, type TaskDeletion } from '../db/database'
import type { ExportData, SyncProvider } from './SyncProvider'

type SyncRecord = {
  id?: string | number
  updatedAt?: Date | string
  order?: number
  orderUpdatedAt?: Date | string
}

function getDeviceId(): string {
  const storageKey = 'sync_device_id'
  const existingDeviceId = localStorage.getItem(storageKey)

  if (existingDeviceId) {
    return existingDeviceId
  }

  const generatedDeviceId = globalThis.crypto?.randomUUID?.()

  if (!generatedDeviceId) {
    throw new Error('Failed to generate a sync device ID')
  }

  localStorage.setItem(storageKey, generatedDeviceId)

  return generatedDeviceId
}

function toDate(value: Date | string | undefined): Date | undefined {
  if (value instanceof Date) {
    return value
  }

  if (typeof value === 'string') {
    return new Date(value)
  }

  return undefined
}

function normalizeTaskDates<T extends { createdAt?: Date | string; updatedAt?: Date | string; completedAt?: Date | string | null; orderUpdatedAt?: Date | string }>(task: T): T {
  const normalizedCreatedAt = toDate(task.createdAt) ?? new Date()
  const normalizedUpdatedAt = toDate(task.updatedAt) ?? new Date()
  const normalizedCompletedAt = task.completedAt ? toDate(task.completedAt) ?? null : null
  const normalizedOrderUpdatedAt = toDate(task.orderUpdatedAt)

  return {
    ...task,
    createdAt: normalizedCreatedAt as T['createdAt'],
    updatedAt: normalizedUpdatedAt as T['updatedAt'],
    completedAt: normalizedCompletedAt as T['completedAt'],
    orderUpdatedAt: normalizedOrderUpdatedAt as T['orderUpdatedAt'],
  }
}

function normalizeTimeSessionDates<T extends { startedAt?: Date | string; endedAt?: Date | string; createdAt?: Date | string; updatedAt?: Date | string }>(session: T): T {
  return {
    ...session,
    startedAt: toDate(session.startedAt) ?? new Date() as T['startedAt'],
    endedAt: toDate(session.endedAt) ?? new Date() as T['endedAt'],
    createdAt: toDate(session.createdAt) ?? new Date() as T['createdAt'],
    updatedAt: toDate(session.updatedAt) ?? new Date() as T['updatedAt'],
  }
}

function getOrderUpdatedAt(item: SyncRecord): Date | undefined {
  return toDate(item.orderUpdatedAt) ?? toDate(item.updatedAt)
}

function mergeById<T extends SyncRecord>(localItems: T[], remoteItems: T[]): T[] {
  const mergedItems = new Map<string, T>()

  for (const item of [...localItems, ...remoteItems]) {
    if (item.id === undefined || item.id === null) {
      continue
    }

    const key = String(item.id)
    const existingItem = mergedItems.get(key)

    if (!existingItem) {
      const normalizedItem = {
        ...item,
        updatedAt: toDate(item.updatedAt) as T['updatedAt'],
        orderUpdatedAt: toDate(item.orderUpdatedAt) as T['orderUpdatedAt'],
      }
      mergedItems.set(key, normalizedItem)
      continue
    }

    const existingUpdatedAt = toDate(existingItem.updatedAt)
    const incomingUpdatedAt = toDate(item.updatedAt)
    const existingOrderUpdatedAt = getOrderUpdatedAt(existingItem)
    const incomingOrderUpdatedAt = getOrderUpdatedAt(item)

    const mergedItem = {
      ...(incomingUpdatedAt && (!existingUpdatedAt || incomingUpdatedAt > existingUpdatedAt) ? item : existingItem),
    }

    if (
      typeof existingItem.order === 'number' &&
      typeof item.order === 'number' &&
      incomingOrderUpdatedAt &&
      (!existingOrderUpdatedAt || incomingOrderUpdatedAt > existingOrderUpdatedAt)
    ) {
      mergedItem.order = item.order
      mergedItem.orderUpdatedAt = incomingOrderUpdatedAt as T['orderUpdatedAt']
    } else if (typeof existingItem.order === 'number') {
      mergedItem.order = existingItem.order
      mergedItem.orderUpdatedAt = existingOrderUpdatedAt as T['orderUpdatedAt']
    }

    if (incomingUpdatedAt && (!existingUpdatedAt || incomingUpdatedAt > existingUpdatedAt)) {
      mergedItem.updatedAt = incomingUpdatedAt as T['updatedAt']
    } else {
      mergedItem.updatedAt = existingUpdatedAt as T['updatedAt']
    }

    mergedItems.set(key, mergedItem)
  }

  return Array.from(mergedItems.values()).map((item) => {
    if ('completedAt' in item || 'createdAt' in item) {
      return normalizeTaskDates(item as never) as T
    }

    return normalizeTimeSessionDates(item as never) as T
  })
}

export async function generateSyncData(): Promise<ExportData> {
  const [tasks, timeSessions, deletedTasks] = await Promise.all([
    db.tasks.toArray(),
    db.timeSessions.toArray(),
    db.taskDeletions.toArray(),
  ])

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    deviceId: getDeviceId(),
    data: { tasks, timeSessions, deletedTasks },
  }
}

function mergeTaskDeletions(local: TaskDeletion[], remote: TaskDeletion[]): TaskDeletion[] {
  const merged = new Map<string, TaskDeletion>()

  for (const deletion of [...local, ...remote]) {
    const deletedAt = toDate(deletion.deletedAt)
    if (!deletedAt) {
      continue
    }

    const existing = merged.get(deletion.id)
    if (!existing || deletedAt > existing.deletedAt) {
      merged.set(deletion.id, { id: deletion.id, deletedAt })
    }
  }

  return Array.from(merged.values())
}

export function mergeSyncData(local: ExportData, remote: ExportData): ExportData {
  const mergedDeletions = new Map(
    mergeTaskDeletions(local.data.deletedTasks ?? [], remote.data.deletedTasks ?? [])
      .map((deletion) => [deletion.id, deletion]),
  )
  const mergedTasks = mergeById(local.data.tasks, remote.data.tasks).filter((task) => {
    const deletion = mergedDeletions.get(task.id)
    if (!deletion) {
      return true
    }

    if (task.updatedAt > deletion.deletedAt) {
      mergedDeletions.delete(task.id)
      return true
    }

    return false
  })
  const mergedTimeSessions = mergeById(local.data.timeSessions, remote.data.timeSessions)

  return {
    version: Math.max(local.version, remote.version, 1),
    exportedAt: new Date().toISOString(),
    deviceId: local.deviceId || remote.deviceId || getDeviceId(),
    data: {
      tasks: mergedTasks.map((task) => normalizeTaskDates(task as never) as never),
      timeSessions: mergedTimeSessions.map((session) => normalizeTimeSessionDates(session as never) as never),
      deletedTasks: Array.from(mergedDeletions.values()),
    },
  }
}

async function applyMergedData(data: ExportData): Promise<void> {
  const deletedTasks = data.data.deletedTasks ?? []
  const deletedTaskIds = deletedTasks.map((deletion) => deletion.id)
  const activeTaskIds = data.data.tasks.map((task) => task.id)

  await db.transaction('rw', db.tasks, db.timeSessions, db.taskDeletions, async () => {
    await db.taskDeletions.bulkDelete(activeTaskIds)
    await db.taskDeletions.bulkPut(deletedTasks)
    await db.tasks.bulkPut(data.data.tasks)
    await db.tasks.bulkDelete(deletedTaskIds)
    await db.timeSessions.bulkPut(data.data.timeSessions)
  })
}

export async function syncToDrive(provider: SyncProvider): Promise<void> {
  const localData = await generateSyncData()
  const remoteData = await provider.download()
  const mergedData = remoteData ? mergeSyncData(localData, remoteData) : localData

  await provider.upload(mergedData)

  await applyMergedData(mergedData)

  window.dispatchEvent(new CustomEvent('sync-completed'))
}

export async function syncFromDrive(provider: SyncProvider): Promise<void> {
  const remoteData = await provider.download()

  if (!remoteData) {
    return
  }

  const localData = await generateSyncData()
  const mergedData = mergeSyncData(localData, remoteData)

  await applyMergedData(mergedData)

  window.dispatchEvent(new CustomEvent('sync-completed'))

  await provider.upload(mergedData)
}

export { getDeviceId }
