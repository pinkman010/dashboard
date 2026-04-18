export type BoardStatus =
  | 'wishlist'
  | 'ready'
  | 'applied'
  | 'assessment'
  | 'interview'
  | 'offer'
  | 'closed'

export type Priority = 'high' | 'medium' | 'low'
export type InterestLevel = 'dream' | 'match' | 'fallback'
export type MaterialStatus = 'missing' | 'preparing' | 'ready' | 'submitted'
export type ReminderType = 'deadline' | 'task' | 'interview' | 'offer'
export type UrgencyLevel = 'critical' | 'soon' | 'normal'

export interface MaterialItem {
  id: string
  name: string
  status: MaterialStatus
}

export interface TimelineEvent {
  id: string
  date: string
  title: string
  description?: string
}

export interface NextAction {
  title: string
  dueDate: string
  type: ReminderType
}

export interface Application {
  id: string
  company: string
  role: string
  location: string
  source: string
  industry: string
  salaryRange: string
  summary: string
  notes: string
  tags: string[]
  status: BoardStatus
  priority: Priority
  interest: InterestLevel
  deadline: string
  nextAction: NextAction
  materials: MaterialItem[]
  timeline: TimelineEvent[]
  lastUpdated: string
  sortOrder: number
}

export interface ApplicationFormData {
  company: string
  role: string
  location: string
  source: string
  industry: string
  salaryRange: string
  summary: string
  notes: string
  tags: string[]
  status: BoardStatus
  priority: Priority
  interest: InterestLevel
  deadline: string
  nextAction: NextAction
  materials: MaterialItem[]
}

export interface ApplicationFilters {
  search: string
  priority: 'all' | Priority
  urgency: 'all' | UrgencyLevel
  source: 'all' | string
}

export interface CalendarEvent {
  id: string
  applicationId: string
  date: string
  title: string
  label: string
  tone: 'accent' | 'warning' | 'success'
}
