import type {
  Assignment,
  Course,
  Semester,
  Task,
} from '../types/models'

export type GuestRecord = {
  id: string
  user_id: string
  created_at: string
  updated_at: string
}

export type GuestCollectionMap = {
  semesters: Semester
  courses: Course
  assignments: Assignment
  tasks: Task
}

export type GuestCollection = keyof GuestCollectionMap

const STORAGE_PREFIX = 'ustad1:guest:'

function storageKey(collection: string): string {
  return `${STORAGE_PREFIX}${collection}`
}

function getStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function readGuestRecords<K extends GuestCollection>(
  collection: K,
): GuestCollectionMap[K][] {
  try {
    const storage = getStorage()
    if (!storage) return []

    const value = storage.getItem(storageKey(collection))
    if (!value) return []

    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed as GuestCollectionMap[K][] : []
  } catch {
    return []
  }
}

export function writeGuestRecords<K extends GuestCollection>(
  collection: K,
  records: GuestCollectionMap[K][],
): boolean {
  try {
    const storage = getStorage()
    if (!storage) return false

    storage.setItem(storageKey(collection), JSON.stringify(records))
    return true
  } catch {
    return false
  }
}

export function createGuestRecord<T extends GuestRecord>(
  values: Omit<T, keyof GuestRecord>,
): T {
  const now = new Date().toISOString()
  const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `guest-${Date.now()}-${Math.random().toString(36).slice(2)}`

  return {
    ...values,
    id,
    user_id: 'guest',
    created_at: now,
    updated_at: now,
  } as T
}

export function readGuestValue<T>(key: string, fallback: T): T {
  try {
    const storage = getStorage()
    if (!storage) return fallback

    const value = storage.getItem(storageKey(key))
    if (!value) return fallback

    return JSON.parse(value) as T
  } catch {
    return fallback
  }
}

export function writeGuestValue<T>(key: string, value: T): boolean {
  try {
    const storage = getStorage()
    if (!storage) return false

    storage.setItem(storageKey(key), JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
