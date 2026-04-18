import { seedApplications, sortApplications } from './data'
import type { Application } from './types'

const storageKey = 'job-application-board/v1'

export interface ApplicationRepository {
  list: () => Promise<Application[]>
  save: (applications: Application[]) => Promise<void>
  reset: () => Promise<Application[]>
}

const cloneApplications = (applications: Application[]) =>
  JSON.parse(JSON.stringify(applications)) as Application[]

const hasWindow = () => typeof window !== 'undefined'

export const localApplicationRepository: ApplicationRepository = {
  async list() {
    if (!hasWindow()) {
      return cloneApplications(seedApplications)
    }

    const raw = window.localStorage.getItem(storageKey)

    if (!raw) {
      const seeded = cloneApplications(seedApplications)
      window.localStorage.setItem(storageKey, JSON.stringify(seeded))
      return seeded
    }

    try {
      return sortApplications(JSON.parse(raw) as Application[])
    } catch {
      const seeded = cloneApplications(seedApplications)
      window.localStorage.setItem(storageKey, JSON.stringify(seeded))
      return seeded
    }
  },

  async save(applications) {
    if (!hasWindow()) {
      return
    }

    window.localStorage.setItem(storageKey, JSON.stringify(sortApplications(applications)))
  },

  async reset() {
    const seeded = cloneApplications(seedApplications)

    if (hasWindow()) {
      window.localStorage.setItem(storageKey, JSON.stringify(seeded))
    }

    return seeded
  },
}
