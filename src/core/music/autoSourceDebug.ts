export type AutoSourceDebugStage = 'source' | 'search'

export interface AutoSourceDebugState {
  jobId: number
  stage: AutoSourceDebugStage
  startedAt: number
  timeoutMs?: number
  apiName?: string
  platformName?: string
  songName?: string
  singer?: string
  attempt?: number
  total?: number
}

type Listener = (state: AutoSourceDebugState | null) => void

const listeners = new Set<Listener>()
let currentState: AutoSourceDebugState | null = null

const emit = (state: AutoSourceDebugState | null) => {
  currentState = state
  for (const listener of listeners) listener(state)
}

export const subscribeAutoSourceDebug = (listener: Listener): (() => void) => {
  listeners.add(listener)
  listener(currentState)
  return () => {
    listeners.delete(listener)
  }
}

export const clearAutoSourceDebug = () => {
  if (currentState !== null) emit(null)
}

export const finishAutoSourceDebug = (jobId: number) => {
  if (currentState?.jobId !== jobId) return
  emit(null)
}

export const startAutoSourceDebugAttempt = (params: {
  jobId: number
  apiName: string
  platformName: string
  songName?: string
  singer?: string
  startedAt: number
  timeoutMs: number
  attempt: number
  total: number
}) => {
  emit({
    ...params,
    stage: 'source',
  })
}

export const startAutoSourceDebugSearch = (params: {
  jobId: number
  songName?: string
  singer?: string
}) => {
  emit({
    ...params,
    stage: 'search',
    startedAt: Date.now(),
  })
}
