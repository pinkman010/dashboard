import { create } from 'zustand'
import {
  createEmptyFormData,
  defaultFilters,
  sortApplications,
  statusOrder,
} from './data'
import { localApplicationRepository } from './repository'
import type {
  Application,
  ApplicationFilters,
  ApplicationFormData,
  BoardStatus,
  TimelineEvent,
} from './types'

type ModalMode = 'create' | 'edit' | null

interface ApplicationStore {
  applications: Application[]
  filters: ApplicationFilters
  selectedId: string | null
  isReady: boolean
  isModalOpen: boolean
  modalMode: ModalMode
  init: () => Promise<void>
  setFilters: (filters: Partial<ApplicationFilters>) => void
  setSelectedId: (id: string | null) => void
  openCreateModal: () => void
  openEditModal: (id: string) => void
  closeModal: () => void
  upsertApplication: (payload: ApplicationFormData & { id?: string }) => Promise<void>
  deleteApplication: (id: string) => Promise<void>
  moveApplication: (
    activeId: string,
    targetStatus: BoardStatus,
    targetId?: string,
  ) => Promise<void>
  resetToSeed: () => Promise<void>
}

const repository = localApplicationRepository

const nowDate = () => new Date().toISOString().slice(0, 10)

const createTimelineEvent = (title: string, description?: string): TimelineEvent => ({
  id: globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
  date: nowDate(),
  title,
  description,
})

const normalizeApplications = (applications: Application[]) => {
  const grouped = new Map<BoardStatus, Application[]>()

  statusOrder.forEach((status) => grouped.set(status, []))

  sortApplications(applications).forEach((application) => {
    grouped.get(application.status)?.push(application)
  })

  return statusOrder.flatMap((status) =>
    (grouped.get(status) ?? []).map((application, index) => ({
      ...application,
      sortOrder: index,
    })),
  )
}

const persistApplications = async (applications: Application[]) => {
  const normalized = normalizeApplications(applications)
  await repository.save(normalized)
  return normalized
}

const createApplicationRecord = (
  payload: ApplicationFormData & { id?: string },
  applications: Application[],
) => {
  const sameStatusCount = applications.filter(
    (application) => application.status === payload.status,
  ).length

  return {
    ...payload,
    id: payload.id ?? globalThis.crypto?.randomUUID?.() ?? `${Date.now()}`,
    tags: payload.tags.filter(Boolean),
    lastUpdated: nowDate(),
    sortOrder: sameStatusCount,
    timeline: [
      createTimelineEvent(`创建岗位：${payload.company} ${payload.role}`),
      ...(payload.nextAction.title
        ? [createTimelineEvent(`下一步：${payload.nextAction.title}`)]
        : []),
    ],
  }
}

const updateApplicationRecord = (
  previous: Application,
  payload: ApplicationFormData,
  applications: Application[],
) => {
  const statusChanged = previous.status !== payload.status
  const sameStatusCount = applications.filter(
    (application) => application.status === payload.status && application.id !== previous.id,
  ).length

  const nextTimeline = [...previous.timeline]

  if (statusChanged) {
    nextTimeline.unshift(createTimelineEvent(`状态更新为：${payload.status}`))
  }

  if (
    previous.nextAction.title !== payload.nextAction.title ||
    previous.nextAction.dueDate !== payload.nextAction.dueDate
  ) {
    nextTimeline.unshift(createTimelineEvent(`下一步更新：${payload.nextAction.title || '待补充'}`))
  }

  return {
    ...previous,
    ...payload,
    tags: payload.tags.filter(Boolean),
    lastUpdated: nowDate(),
    sortOrder: statusChanged ? sameStatusCount : previous.sortOrder,
    timeline: nextTimeline,
  }
}

const reorderApplications = (
  applications: Application[],
  activeId: string,
  targetStatus: BoardStatus,
  targetId?: string,
) => {
  const active = applications.find((application) => application.id === activeId)

  if (!active) {
    return applications
  }

  const grouped = new Map<BoardStatus, Application[]>()
  statusOrder.forEach((status) => grouped.set(status, []))

  applications.forEach((application) => {
    if (application.id === activeId) {
      return
    }

    grouped.get(application.status)?.push({ ...application })
  })

  const destination = grouped.get(targetStatus) ?? []
  const insertIndex =
    targetId && targetId !== activeId
      ? Math.max(
          destination.findIndex((application) => application.id === targetId),
          0,
        )
      : destination.length

  destination.splice(insertIndex, 0, {
    ...active,
    status: targetStatus,
    lastUpdated: nowDate(),
    timeline:
      active.status === targetStatus
        ? active.timeline
        : [createTimelineEvent(`拖拽移动到：${targetStatus}`), ...active.timeline],
  })

  grouped.set(targetStatus, destination)

  return statusOrder.flatMap((status) =>
    (grouped.get(status) ?? []).map((application, index) => ({
      ...application,
      sortOrder: index,
    })),
  )
}

export const useApplicationStore = create<ApplicationStore>((set, get) => ({
  applications: [],
  filters: defaultFilters,
  selectedId: null,
  isReady: false,
  isModalOpen: false,
  modalMode: null,

  async init() {
    if (get().isReady) {
      return
    }

    const applications = await repository.list()
    set({ applications: normalizeApplications(applications), isReady: true })
  },

  setFilters(filters) {
    set((state) => ({
      filters: {
        ...state.filters,
        ...filters,
      },
    }))
  },

  setSelectedId(id) {
    set({ selectedId: id })
  },

  openCreateModal() {
    set({ isModalOpen: true, modalMode: 'create', selectedId: null })
  },

  openEditModal(id) {
    set({ isModalOpen: true, modalMode: 'edit', selectedId: id })
  },

  closeModal() {
    set({ isModalOpen: false, modalMode: null })
  },

  async upsertApplication(payload) {
    const { applications } = get()
    const previous = payload.id
      ? applications.find((application) => application.id === payload.id)
      : undefined

    const nextApplications = previous
      ? applications.map((application) =>
          application.id === previous.id
            ? updateApplicationRecord(previous, payload, applications)
            : application,
        )
      : [...applications, createApplicationRecord(payload, applications)]

    const persisted = await persistApplications(nextApplications)
    set({
      applications: persisted,
      isModalOpen: false,
      modalMode: null,
      selectedId: previous?.id ?? null,
    })
  },

  async deleteApplication(id) {
    const nextApplications = get().applications.filter(
      (application) => application.id !== id,
    )
    const persisted = await persistApplications(nextApplications)
    set({
      applications: persisted,
      selectedId: get().selectedId === id ? null : get().selectedId,
    })
  },

  async moveApplication(activeId, targetStatus, targetId) {
    const nextApplications = reorderApplications(
      get().applications,
      activeId,
      targetStatus,
      targetId,
    )
    const persisted = await persistApplications(nextApplications)
    set({ applications: persisted })
  },

  async resetToSeed() {
    const applications = await repository.reset()
    set({
      applications: normalizeApplications(applications),
      filters: defaultFilters,
      selectedId: null,
      isModalOpen: false,
      modalMode: null,
    })
  },
}))

export const getModalFormData = (
  applications: Application[],
  selectedId: string | null,
  mode: ModalMode,
) => {
  if (mode !== 'edit' || !selectedId) {
    return createEmptyFormData()
  }

  const application = applications.find((item) => item.id === selectedId)

  if (!application) {
    return createEmptyFormData()
  }

  return {
    company: application.company,
    role: application.role,
    location: application.location,
    source: application.source,
    industry: application.industry,
    salaryRange: application.salaryRange,
    summary: application.summary,
    notes: application.notes,
    tags: application.tags,
    status: application.status,
    priority: application.priority,
    interest: application.interest,
    deadline: application.deadline,
    nextAction: application.nextAction,
    materials: application.materials,
  }
}
