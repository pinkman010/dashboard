import { useDeferredValue, useEffect, useState } from 'react'
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { format, isSameMonth, isToday, startOfMonth, addMonths, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import {
  BarChart3,
  BriefcaseBusiness,
  CalendarClock,
  CircleAlert,
  Filter,
  GripVertical,
  LayoutDashboard,
  ListTodo,
  PencilLine,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react'
import clsx from 'clsx'
import {
  filterApplications,
  formatDateLabel,
  getAverageMaterialCompletion,
  getCalendarEvents,
  getConversionMetrics,
  getDaysUntil,
  getMaterialCompletion,
  getRiskFlags,
  getStageCounts,
  getUrgencyLevel,
  interestMeta,
  materialStatusMeta,
  priorityMeta,
  sourceOptions,
  statusMeta,
  statusOrder,
  urgencyMeta,
} from './data'
import { getModalFormData, useApplicationStore } from './store'
import type {
  Application,
  ApplicationFilters,
  ApplicationFormData,
  BoardStatus,
  CalendarEvent,
  MaterialItem,
} from './types'

type ViewKey = 'dashboard' | 'board' | 'calendar' | 'analytics'

const viewTabs: Array<{
  key: ViewKey
  label: string
  icon: typeof LayoutDashboard
}> = [
  { key: 'dashboard', label: '总览', icon: LayoutDashboard },
  { key: 'board', label: '申请看板', icon: BriefcaseBusiness },
  { key: 'calendar', label: '日历', icon: CalendarClock },
  { key: 'analytics', label: '数据复盘', icon: BarChart3 },
]

const toneClassMap: Record<CalendarEvent['tone'], string> = {
  accent: 'bg-sky-500/12 text-sky-700 ring-sky-500/20',
  warning: 'bg-amber-500/12 text-amber-700 ring-amber-500/20',
  success: 'bg-emerald-500/12 text-emerald-700 ring-emerald-500/20',
}

const resolveInitialView = (): ViewKey => {
  if (typeof window === 'undefined') {
    return 'dashboard'
  }

  const requested = window.location.search
    ? new URLSearchParams(window.location.search).get('view')
    : null

  return viewTabs.some((tab) => tab.key === requested)
    ? (requested as ViewKey)
    : 'dashboard'
}

function App() {
  const [activeView, setActiveView] = useState<ViewKey>(() => resolveInitialView())
  const [calendarMonth, setCalendarMonth] = useState(() => startOfMonth(new Date()))
  const {
    applications,
    filters,
    selectedId,
    isReady,
    isModalOpen,
    modalMode,
    init,
    setFilters,
    setSelectedId,
    openCreateModal,
    openEditModal,
    closeModal,
    upsertApplication,
    deleteApplication,
    moveApplication,
    resetToSeed,
  } = useApplicationStore()
  const deferredSearch = useDeferredValue(filters.search)
  const filteredApplications = filterApplications(applications, {
    ...filters,
    search: deferredSearch,
  })
  const selectedApplication = applications.find(
    (application) => application.id === selectedId,
  )
  const modalFormData = getModalFormData(applications, selectedId, modalMode)
  const stageCounts = getStageCounts(applications)
  const urgentApplications = filteredApplications.filter(
    (application) => getUrgencyLevel(application) !== 'normal',
  )
  const calendarEvents = getCalendarEvents(filteredApplications)
  const conversionMetrics = getConversionMetrics(applications)
  const averageMaterialCompletion = getAverageMaterialCompletion(applications)

  useEffect(() => {
    void init()
  }, [init])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    const url = new URL(window.location.href)
    url.searchParams.set('view', activeView)
    window.history.replaceState(null, '', url)
  }, [activeView])

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 120, tolerance: 6 },
    }),
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const activeId = String(event.active.id)
    const overId = event.over?.id ? String(event.over.id) : undefined

    if (!overId) {
      return
    }

    const target = resolveDropTarget(filteredApplications, overId)
    if (!target) {
      return
    }

    void moveApplication(activeId, target.status, target.itemId)
  }

  if (!isReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--canvas)] px-6">
        <div className="glass-panel max-w-md text-center">
          <p className="eyebrow">正在加载看板数据</p>
          <h1 className="mt-3 text-3xl font-semibold text-[var(--ink)]">
            求职申请管理看板
          </h1>
          <p className="mt-3 text-sm text-[var(--muted)]">
            正在初始化 mock 数据和本地持久化状态。
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--canvas)] text-[var(--ink)]">
      <div className="mx-auto flex min-h-screen max-w-[1500px] flex-col px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        <header className="glass-panel overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 via-amber-400 to-rose-400" />
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl">
              <p className="eyebrow">Campus Job OS</p>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <h1 className="text-3xl font-semibold tracking-[-0.04em] sm:text-5xl">
                  求职申请管理看板
                </h1>
              </div>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)] sm:text-base">
                面向大学生求职季的申请管理系统。支持看板拖拽、材料进度、风险提醒、
                日历视图和投递复盘，数据使用 mock 初始化并持久化到本地。
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:w-[430px]">
              <SummaryBadge
                label="当前岗位"
                value={`${applications.length}`}
                hint="本地持久化"
              />
              <SummaryBadge
                label="高风险事项"
                value={`${urgentApplications.length}`}
                hint="48 小时内优先处理"
              />
              <SummaryBadge
                label="平均材料完成度"
                value={`${averageMaterialCompletion}%`}
                hint="含已提交与已完成"
              />
              <SummaryBadge
                label="Offer 转化"
                value={`${conversionMetrics.offerRate}%`}
                hint="不含仅收藏岗位"
              />
            </div>
          </div>
        </header>

        <section className="mt-5">
          <div className="glass-panel">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <nav className="grid grid-cols-2 gap-2 sm:flex">
                {viewTabs.map((tab) => {
                  const Icon = tab.icon
                  const isActive = activeView === tab.key

                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveView(tab.key)}
                      className={clsx(
                        'inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition',
                        isActive
                          ? 'bg-[var(--ink)] text-white shadow-lg shadow-slate-900/10'
                          : 'bg-white/70 text-[var(--muted)] ring-1 ring-black/5 hover:bg-white',
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {tab.label}
                    </button>
                  )
                })}
              </nav>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-teal-700/20 transition hover:translate-y-[-1px]"
                >
                  <Plus className="h-4 w-4" />
                  新增岗位
                </button>
                <button
                  type="button"
                  onClick={() => void resetToSeed()}
                  className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-sm font-medium text-[var(--ink)] ring-1 ring-black/5 transition hover:bg-white"
                >
                  <RefreshCw className="h-4 w-4" />
                  重置示例数据
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-5">
          <div className="glass-panel">
            <FilterBar
              search={filters.search}
              priority={filters.priority}
              urgency={filters.urgency}
              source={filters.source}
              onChange={(patch) => setFilters(patch)}
            />
          </div>
        </section>

        <main className="mt-5 flex-1">
          {activeView === 'dashboard' ? (
            <DashboardView applications={filteredApplications} stageCounts={stageCounts} />
          ) : null}

          {activeView === 'board' ? (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCorners}
              onDragEnd={handleDragEnd}
            >
              <BoardView
                applications={filteredApplications}
                onSelect={setSelectedId}
                onEdit={openEditModal}
              />
            </DndContext>
          ) : null}

          {activeView === 'calendar' ? (
            <CalendarView
              month={calendarMonth}
              events={calendarEvents}
              applications={filteredApplications}
              onPrevMonth={() => setCalendarMonth((current) => addMonths(current, -1))}
              onNextMonth={() => setCalendarMonth((current) => addMonths(current, 1))}
              onSelect={setSelectedId}
            />
          ) : null}

          {activeView === 'analytics' ? (
            <AnalyticsView applications={filteredApplications} />
          ) : null}
        </main>
      </div>

      {selectedApplication ? (
        <ApplicationDetailDrawer
          application={selectedApplication}
          onClose={() => setSelectedId(null)}
          onEdit={() => openEditModal(selectedApplication.id)}
          onDelete={() => {
            if (window.confirm('确认删除该岗位记录吗？')) {
              void deleteApplication(selectedApplication.id)
            }
          }}
        />
      ) : null}

      {isModalOpen ? (
        <ApplicationFormModal
          key={`${modalMode ?? 'create'}-${selectedId ?? 'new'}`}
          initialValue={modalFormData}
          mode={modalMode ?? 'create'}
          onClose={closeModal}
          onSubmit={(value) =>
            void upsertApplication(
              modalMode === 'edit' && selectedId ? { ...value, id: selectedId } : value,
            )
          }
        />
      ) : null}
    </div>
  )
}

function SummaryBadge({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint: string
}) {
  return (
    <div className="rounded-[28px] bg-white/75 p-4 ring-1 ring-black/5">
      <p className="text-xs uppercase tracking-[0.22em] text-[var(--muted)]">{label}</p>
      <div className="mt-2 flex items-end justify-between gap-3">
        <span className="text-3xl font-semibold tracking-[-0.04em]">{value}</span>
        <span className="text-xs text-[var(--muted)]">{hint}</span>
      </div>
    </div>
  )
}

function FilterBar({
  search,
  priority,
  urgency,
  source,
  onChange,
}: {
  search: string
  priority: ApplicationFilters['priority']
  urgency: ApplicationFilters['urgency']
  source: ApplicationFilters['source']
  onChange: (patch: Partial<ApplicationFilters>) => void
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
        <input
          value={search}
          onChange={(event) => onChange({ search: event.target.value })}
          placeholder="搜索公司、岗位、标签或备注"
          className="w-full rounded-full border-none bg-white/80 py-3 pl-11 pr-4 text-sm outline-none ring-1 ring-black/5 placeholder:text-[var(--muted)] focus:ring-2 focus:ring-teal-500/30"
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <SelectField
          icon={<Filter className="h-4 w-4" />}
          value={priority}
          onChange={(value) =>
            onChange({ priority: value as ApplicationFilters['priority'] })
          }
          options={[
            { label: '全部优先级', value: 'all' },
            { label: '高优先级', value: 'high' },
            { label: '中优先级', value: 'medium' },
            { label: '低优先级', value: 'low' },
          ]}
        />
        <SelectField
          icon={<CircleAlert className="h-4 w-4" />}
          value={urgency}
          onChange={(value) =>
            onChange({ urgency: value as ApplicationFilters['urgency'] })
          }
          options={[
            { label: '全部风险', value: 'all' },
            { label: '高风险', value: 'critical' },
            { label: '需跟进', value: 'soon' },
            { label: '平稳', value: 'normal' },
          ]}
        />
        <SelectField
          icon={<BriefcaseBusiness className="h-4 w-4" />}
          value={source}
          onChange={(value) => onChange({ source: value })}
          options={[
            { label: '全部来源', value: 'all' },
            ...sourceOptions.map((item) => ({ label: item, value: item })),
          ]}
        />
      </div>
    </div>
  )
}

function SelectField({
  icon,
  value,
  options,
  onChange,
}: {
  icon: React.ReactNode
  value: string
  options: Array<{ label: string; value: string }>
  onChange: (value: string) => void
}) {
  return (
    <label className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-2 text-sm text-[var(--muted)] ring-1 ring-black/5">
      {icon}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="bg-transparent pr-2 text-[var(--ink)] outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function DashboardView({
  applications,
  stageCounts,
}: {
  applications: Application[]
  stageCounts: Array<{ status: BoardStatus; count: number }>
}) {
  const urgentApplications = applications.filter(
    (application) => getUrgencyLevel(application) !== 'normal',
  )
  const totalOpen = applications.filter((application) => application.status !== 'closed').length
  const totalDeadlineSoon = applications.filter((application) => {
    const days = getDaysUntil(application.deadline)
    return days !== null && days <= 3 && days >= 0
  }).length

  return (
    <div className="grid gap-5 xl:grid-cols-[1.3fr,0.7fr]">
      <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            icon={<BriefcaseBusiness className="h-5 w-5" />}
            label="活跃申请"
            value={`${totalOpen}`}
            tone="from-teal-500/20 to-cyan-400/10"
          />
          <MetricCard
            icon={<CalendarClock className="h-5 w-5" />}
            label="3 天内截止"
            value={`${totalDeadlineSoon}`}
            tone="from-amber-500/20 to-orange-400/10"
          />
          <MetricCard
            icon={<CircleAlert className="h-5 w-5" />}
            label="高风险事项"
            value={`${urgentApplications.length}`}
            tone="from-rose-500/20 to-rose-300/10"
          />
          <MetricCard
            icon={<TrendingUp className="h-5 w-5" />}
            label="平均材料完成度"
            value={`${getAverageMaterialCompletion(applications)}%`}
            tone="from-emerald-500/20 to-lime-300/10"
          />
        </div>

        <div className="glass-panel">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">Pipeline</p>
              <h2 className="mt-2 text-2xl font-semibold">申请漏斗与阶段分布</h2>
            </div>
            <ListTodo className="h-5 w-5 text-[var(--muted)]" />
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {stageCounts.map((item) => (
              <div key={item.status} className="rounded-[26px] bg-white/75 p-4 ring-1 ring-black/5">
                <p className="text-sm font-semibold">{statusMeta[item.status].label}</p>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {statusMeta[item.status].description}
                </p>
                <p className="mt-5 text-3xl font-semibold tracking-[-0.04em]">
                  {item.count}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <div className="glass-panel">
          <div className="flex items-center justify-between">
            <div>
              <p className="eyebrow">Urgent Queue</p>
              <h2 className="mt-2 text-2xl font-semibold">优先处理事项</h2>
            </div>
            <CircleAlert className="h-5 w-5 text-rose-500" />
          </div>
          <div className="mt-5 space-y-3">
            {urgentApplications.length ? (
              urgentApplications.map((application) => {
                const urgency = urgencyMeta[getUrgencyLevel(application)]

                return (
                  <div key={application.id} className="rounded-2xl bg-white/75 p-4 ring-1 ring-black/5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">
                          {application.company} · {application.role}
                        </p>
                        <p className="mt-1 text-sm text-[var(--muted)]">
                          {application.nextAction.title}
                        </p>
                      </div>
                      <span className={clsx('chip', urgency.tone)}>{urgency.label}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-sm">
                      <span className="text-[var(--muted)]">
                        {formatDateLabel(application.nextAction.dueDate)}
                      </span>
                      <span className="font-medium text-[var(--ink)]">
                        材料 {getMaterialCompletion(application.materials)}%
                      </span>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="rounded-2xl bg-white/70 p-4 text-sm text-[var(--muted)] ring-1 ring-black/5">
                当前筛选结果下没有紧急事项。
              </div>
            )}
          </div>
        </div>

        <div className="glass-panel">
          <p className="eyebrow">Decision Aid</p>
          <h2 className="mt-2 text-2xl font-semibold">风险提示与复盘入口</h2>
          <div className="mt-5 space-y-3">
            {applications.slice(0, 4).map((application) => {
              const flags = getRiskFlags(application)

              return (
                <div key={application.id} className="rounded-2xl bg-white/75 p-4 ring-1 ring-black/5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold">{application.company}</p>
                      <p className="text-sm text-[var(--muted)]">{application.role}</p>
                    </div>
                    <span className="text-sm text-[var(--muted)]">
                      {formatDateLabel(application.deadline)}
                    </span>
                  </div>
                  <p className="mt-3 text-sm text-[var(--ink)]">
                    {flags[0] ?? '状态推进正常，继续按照下一步动作执行。'}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

function MetricCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode
  label: string
  value: string
  tone: string
}) {
  return (
    <div className={clsx('glass-panel bg-gradient-to-br', tone)}>
      <div className="flex items-center justify-between">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-white/70 text-[var(--ink)]">
          {icon}
        </span>
        <span className="eyebrow">实时更新</span>
      </div>
      <p className="mt-6 text-sm text-[var(--muted)]">{label}</p>
      <p className="mt-2 text-4xl font-semibold tracking-[-0.05em]">{value}</p>
    </div>
  )
}

function BoardView({
  applications,
  onSelect,
  onEdit,
}: {
  applications: Application[]
  onSelect: (id: string) => void
  onEdit: (id: string) => void
}) {
  return (
    <div className="flex gap-4 overflow-x-auto pb-3">
      {statusOrder.map((status) => {
        const columnApplications = applications
          .filter((application) => application.status === status)
          .sort((left, right) => left.sortOrder - right.sortOrder)

        return (
          <BoardColumn
            key={status}
            status={status}
            applications={columnApplications}
            onSelect={onSelect}
            onEdit={onEdit}
          />
        )
      })}
    </div>
  )
}

function BoardColumn({
  status,
  applications,
  onSelect,
  onEdit,
}: {
  status: BoardStatus
  applications: Application[]
  onSelect: (id: string) => void
  onEdit: (id: string) => void
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `column-${status}`,
  })

  return (
    <section
      ref={setNodeRef}
      className={clsx(
        'glass-panel min-w-[300px] flex-1 bg-gradient-to-b',
        statusMeta[status].accent,
        isOver && 'ring-2 ring-teal-500/30',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow">{statusMeta[status].label}</p>
          <h2 className="mt-2 text-xl font-semibold">{applications.length} 个岗位</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">{statusMeta[status].description}</p>
        </div>
        <span className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-[var(--ink)] ring-1 ring-black/5">
          {applications.length}
        </span>
      </div>

      <SortableContext
        items={applications.map((application) => application.id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="mt-5 space-y-3">
          {applications.length ? (
            applications.map((application) => (
              <ApplicationCard
                key={application.id}
                application={application}
                onSelect={onSelect}
                onEdit={onEdit}
              />
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-400/35 bg-white/45 px-4 py-8 text-center text-sm text-[var(--muted)]">
              把卡片拖到这里
            </div>
          )}
        </div>
      </SortableContext>
    </section>
  )
}

function ApplicationCard({
  application,
  onSelect,
  onEdit,
}: {
  application: Application
  onSelect: (id: string) => void
  onEdit: (id: string) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: application.id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }
  const urgency = urgencyMeta[getUrgencyLevel(application)]
  const materialProgress = getMaterialCompletion(application.materials)
  const riskFlags = getRiskFlags(application)

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={clsx(
        'rounded-[26px] bg-white/88 p-4 shadow-[0_12px_30px_rgba(15,23,42,0.08)] ring-1 ring-black/5 backdrop-blur transition',
        isDragging && 'rotate-[1deg] shadow-[0_18px_40px_rgba(15,23,42,0.14)]',
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          className="mt-1 cursor-grab rounded-xl bg-slate-100 p-2 text-slate-500 active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onSelect(application.id)}
          className="flex-1 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-base font-semibold">{application.company}</p>
              <p className="mt-1 text-sm text-[var(--muted)]">{application.role}</p>
            </div>
            <span className={clsx('chip', urgency.tone)}>{urgency.label}</span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <span className={clsx('chip', priorityMeta[application.priority].tone)}>
              {priorityMeta[application.priority].label}
            </span>
            <span className={clsx('chip', interestMeta[application.interest].tone)}>
              {interestMeta[application.interest].label}
            </span>
          </div>

          <div className="mt-4 grid gap-2 text-sm text-[var(--muted)]">
            <p>截止：{formatDateLabel(application.deadline)}</p>
            <p>下一步：{application.nextAction.title}</p>
            <p>材料完成度：{materialProgress}%</p>
          </div>

          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200/70">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-400"
              style={{ width: `${materialProgress}%` }}
            />
          </div>

          {riskFlags[0] ? (
            <p className="mt-3 text-xs text-rose-600">{riskFlags[0]}</p>
          ) : null}
        </button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3">
        <span className="text-xs text-[var(--muted)]">
          {application.location} · {application.source}
        </span>
        <button
          type="button"
          onClick={() => onEdit(application.id)}
          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-[var(--ink)] transition hover:bg-slate-200"
        >
          <PencilLine className="h-3.5 w-3.5" />
          编辑
        </button>
      </div>
    </article>
  )
}

function CalendarView({
  month,
  events,
  applications,
  onPrevMonth,
  onNextMonth,
  onSelect,
}: {
  month: Date
  events: CalendarEvent[]
  applications: Application[]
  onPrevMonth: () => void
  onNextMonth: () => void
  onSelect: (id: string) => void
}) {
  const monthStart = startOfMonth(month)
  const days = eachDayOfInterval({
    start: startOfWeek(monthStart, { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(monthStart), { weekStartsOn: 1 }),
  })

  return (
    <div className="grid gap-5 xl:grid-cols-[1.2fr,0.8fr]">
      <div className="glass-panel">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="eyebrow">Calendar</p>
            <h2 className="mt-2 text-2xl font-semibold">
              {format(monthStart, 'yyyy年 M月', { locale: zhCN })}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrevMonth}
              className="rounded-full bg-white/80 px-4 py-2 text-sm ring-1 ring-black/5"
            >
              上个月
            </button>
            <button
              type="button"
              onClick={onNextMonth}
              className="rounded-full bg-white/80 px-4 py-2 text-sm ring-1 ring-black/5"
            >
              下个月
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-7 gap-2 text-center text-xs font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
          {['周一', '周二', '周三', '周四', '周五', '周六', '周日'].map((label) => (
            <div key={label} className="py-2">
              {label}
            </div>
          ))}
        </div>

        <div className="mt-2 grid grid-cols-7 gap-2">
          {days.map((day) => {
            const dayEvents = events.filter((event) => event.date === format(day, 'yyyy-MM-dd'))

            return (
              <div
                key={day.toISOString()}
                className={clsx(
                  'min-h-[126px] rounded-[24px] border px-3 py-3 transition',
                  isSameMonth(day, monthStart)
                    ? 'border-black/5 bg-white/70'
                    : 'border-transparent bg-white/35 text-slate-400',
                  isToday(day) && 'border-teal-500/35 bg-teal-500/8',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{format(day, 'd')}</span>
                  {isToday(day) ? (
                    <span className="rounded-full bg-teal-500/12 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                      今天
                    </span>
                  ) : null}
                </div>
                <div className="mt-3 space-y-2">
                  {dayEvents.slice(0, 3).map((event) => (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => onSelect(event.applicationId)}
                      className={clsx(
                        'w-full rounded-2xl px-2.5 py-2 text-left text-[11px] font-medium ring-1 transition hover:opacity-90',
                        toneClassMap[event.tone],
                      )}
                    >
                      <p>{event.label}</p>
                      <p className="mt-1 truncate text-[10px] opacity-80">{event.title}</p>
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="space-y-5">
        <div className="glass-panel">
          <p className="eyebrow">Agenda</p>
          <h2 className="mt-2 text-2xl font-semibold">本月关键日程</h2>
          <div className="mt-5 space-y-3">
            {events.slice(0, 8).map((event) => (
              <div key={event.id} className="rounded-2xl bg-white/75 p-4 ring-1 ring-black/5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{event.title}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">{event.label}</p>
                  </div>
                  <span className={clsx('chip', toneClassMap[event.tone])}>
                    {formatDateLabel(event.date)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel">
          <p className="eyebrow">Cross Check</p>
          <h2 className="mt-2 text-2xl font-semibold">与看板联动的面试队列</h2>
          <div className="mt-5 space-y-3">
            {applications
              .filter((application) => ['assessment', 'interview', 'offer'].includes(application.status))
              .slice(0, 5)
              .map((application) => (
                <div key={application.id} className="rounded-2xl bg-white/75 p-4 ring-1 ring-black/5">
                  <p className="font-semibold">
                    {application.company} · {application.role}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {application.nextAction.title}
                  </p>
                  <p className="mt-3 text-xs text-[var(--muted)]">
                    {formatDateLabel(application.nextAction.dueDate, 'M月d日 EEEE')}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function AnalyticsView({ applications }: { applications: Application[] }) {
  const stageCounts = getStageCounts(applications)
  const metrics = getConversionMetrics(applications)
  const total = applications.length || 1

  return (
    <div className="grid gap-5 xl:grid-cols-[0.9fr,1.1fr]">
      <div className="space-y-5">
        <div className="glass-panel">
          <p className="eyebrow">Funnel Metrics</p>
          <h2 className="mt-2 text-2xl font-semibold">转化效率</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <MetricCard
              icon={<TrendingUp className="h-5 w-5" />}
              label="进入面试"
              value={`${metrics.interviewRate}%`}
              tone="from-sky-500/20 to-cyan-400/10"
            />
            <MetricCard
              icon={<BriefcaseBusiness className="h-5 w-5" />}
              label="拿到 Offer"
              value={`${metrics.offerRate}%`}
              tone="from-emerald-500/20 to-lime-300/10"
            />
            <MetricCard
              icon={<RefreshCw className="h-5 w-5" />}
              label="已结束岗位"
              value={`${metrics.closureRate}%`}
              tone="from-slate-500/20 to-slate-300/10"
            />
          </div>
        </div>

        <div className="glass-panel">
          <p className="eyebrow">Source Mix</p>
          <h2 className="mt-2 text-2xl font-semibold">投递来源分布</h2>
          <div className="mt-6 space-y-3">
            {sourceOptions
              .map((source) => ({
                source,
                count: applications.filter((application) => application.source === source).length,
              }))
              .filter((item) => item.count > 0)
              .map((item) => (
                <div key={item.source}>
                  <div className="flex items-center justify-between text-sm">
                    <span>{item.source}</span>
                    <span className="text-[var(--muted)]">{item.count}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200/70">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-teal-500 to-cyan-400"
                      style={{ width: `${Math.round((item.count / total) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <div className="glass-panel">
          <p className="eyebrow">Stage Breakdown</p>
          <h2 className="mt-2 text-2xl font-semibold">阶段结构</h2>
          <div className="mt-6 space-y-4">
            {stageCounts.map((item) => (
              <div key={item.status}>
                <div className="flex items-center justify-between text-sm">
                  <span>{statusMeta[item.status].label}</span>
                  <span className="text-[var(--muted)]">
                    {item.count} / {total}
                  </span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-200/70">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-teal-500 via-cyan-400 to-amber-300"
                    style={{ width: `${Math.round((item.count / total) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel">
          <p className="eyebrow">Signal Summary</p>
          <h2 className="mt-2 text-2xl font-semibold">筛选结果洞察</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {applications.slice(0, 6).map((application) => (
              <div key={application.id} className="rounded-2xl bg-white/75 p-4 ring-1 ring-black/5">
                <p className="font-semibold">
                  {application.company} · {application.role}
                </p>
                <p className="mt-2 text-sm text-[var(--muted)]">
                  当前阶段：{statusMeta[application.status].label}
                </p>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  材料完成度：{getMaterialCompletion(application.materials)}%
                </p>
                <p className="mt-3 text-sm">{application.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function ApplicationDetailDrawer({
  application,
  onClose,
  onEdit,
  onDelete,
}: {
  application: Application
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const riskFlags = getRiskFlags(application)

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/35 backdrop-blur-sm">
      <aside className="h-full w-full max-w-[520px] overflow-y-auto bg-[rgba(252,250,245,0.96)] px-5 py-5 shadow-[0_20px_50px_rgba(15,23,42,0.24)] sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow">Application Detail</p>
            <h2 className="mt-2 text-2xl font-semibold">
              {application.company} · {application.role}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {application.location} · {application.industry} · {application.source}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/80 p-2 ring-1 ring-black/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <span className={clsx('chip', priorityMeta[application.priority].tone)}>
            {priorityMeta[application.priority].label}
          </span>
          <span className={clsx('chip', interestMeta[application.interest].tone)}>
            {interestMeta[application.interest].label}
          </span>
          <span className={clsx('chip', urgencyMeta[getUrgencyLevel(application)].tone)}>
            {urgencyMeta[getUrgencyLevel(application)].label}
          </span>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <DetailCard label="截止日期" value={formatDateLabel(application.deadline)} />
          <DetailCard
            label="下一步动作"
            value={`${application.nextAction.title || '待补充'} · ${formatDateLabel(application.nextAction.dueDate)}`}
          />
          <DetailCard label="薪资范围" value={application.salaryRange || '待定'} />
          <DetailCard label="材料完成度" value={`${getMaterialCompletion(application.materials)}%`} />
        </div>

        <section className="mt-6 glass-panel bg-white/72">
          <p className="eyebrow">Summary</p>
          <h3 className="mt-2 text-lg font-semibold">岗位判断</h3>
          <p className="mt-3 text-sm leading-7 text-[var(--ink)]">{application.summary}</p>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">{application.notes}</p>
        </section>

        <section className="mt-5 glass-panel bg-white/72">
          <p className="eyebrow">Material Status</p>
          <h3 className="mt-2 text-lg font-semibold">材料准备</h3>
          <div className="mt-4 space-y-3">
            {application.materials.map((material) => (
              <div
                key={material.id}
                className="flex items-center justify-between rounded-2xl bg-slate-50/90 px-4 py-3 ring-1 ring-black/5"
              >
                <span className="font-medium">{material.name}</span>
                <span className={clsx('text-sm font-medium', materialStatusMeta[material.status].tone)}>
                  {materialStatusMeta[material.status].label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-5 glass-panel bg-white/72">
          <p className="eyebrow">Timeline</p>
          <h3 className="mt-2 text-lg font-semibold">过程记录</h3>
          <div className="mt-4 space-y-3">
            {application.timeline.map((event) => (
              <div key={event.id} className="relative rounded-2xl bg-slate-50/90 px-4 py-3 ring-1 ring-black/5">
                <p className="font-medium">{event.title}</p>
                <p className="mt-1 text-sm text-[var(--muted)]">{formatDateLabel(event.date, 'yyyy年M月d日')}</p>
                {event.description ? (
                  <p className="mt-2 text-sm text-[var(--ink)]">{event.description}</p>
                ) : null}
              </div>
            ))}
          </div>
        </section>

        <section className="mt-5 glass-panel bg-white/72">
          <p className="eyebrow">Risks</p>
          <h3 className="mt-2 text-lg font-semibold">风险与建议</h3>
          <div className="mt-4 space-y-3">
            {(riskFlags.length ? riskFlags : ['当前没有显著风险，继续按计划推进。']).map((flag) => (
              <div key={flag} className="rounded-2xl bg-white/80 px-4 py-3 text-sm ring-1 ring-black/5">
                {flag}
              </div>
            ))}
          </div>
        </section>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-white"
          >
            <PencilLine className="h-4 w-4" />
            编辑岗位
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-2 rounded-full bg-rose-500/12 px-4 py-2 text-sm font-semibold text-rose-700 ring-1 ring-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
            删除岗位
          </button>
        </div>
      </aside>
    </div>
  )
}

function DetailCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[24px] bg-white/80 p-4 ring-1 ring-black/5">
      <p className="text-xs uppercase tracking-[0.18em] text-[var(--muted)]">{label}</p>
      <p className="mt-3 text-sm font-semibold leading-6">{value}</p>
    </div>
  )
}

function ApplicationFormModal({
  initialValue,
  mode,
  onClose,
  onSubmit,
}: {
  initialValue: ApplicationFormData
  mode: 'create' | 'edit'
  onClose: () => void
  onSubmit: (value: ApplicationFormData) => void
}) {
  const [form, setForm] = useState<ApplicationFormData>(initialValue)

  const handleMaterialChange = (index: number, status: MaterialItem['status']) => {
    setForm((current) => ({
      ...current,
      materials: current.materials.map((item, itemIndex) =>
        itemIndex === index ? { ...item, status } : item,
      ),
    }))
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSubmit({
      ...form,
      tags: form.tags.filter(Boolean),
    })
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/40 px-4 py-8 backdrop-blur-sm">
      <div className="mx-auto max-w-4xl rounded-[34px] bg-[rgba(252,250,245,0.98)] p-5 shadow-[0_24px_60px_rgba(15,23,42,0.18)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="eyebrow">{mode === 'create' ? 'Create' : 'Edit'}</p>
            <h2 className="mt-2 text-2xl font-semibold">
              {mode === 'create' ? '新增岗位记录' : '编辑岗位记录'}
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              录入基础信息、下一步动作和材料状态，页面会同步更新看板、日历和统计数据。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/80 p-2 ring-1 ring-black/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <TextInput
              label="公司"
              value={form.company}
              onChange={(value) => setForm((current) => ({ ...current, company: value }))}
              required
            />
            <TextInput
              label="岗位"
              value={form.role}
              onChange={(value) => setForm((current) => ({ ...current, role: value }))}
              required
            />
            <TextInput
              label="地点"
              value={form.location}
              onChange={(value) => setForm((current) => ({ ...current, location: value }))}
            />
            <TextInput
              label="行业"
              value={form.industry}
              onChange={(value) => setForm((current) => ({ ...current, industry: value }))}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SelectInput
              label="状态"
              value={form.status}
              onChange={(value) =>
                setForm((current) => ({ ...current, status: value as BoardStatus }))
              }
              options={statusOrder.map((status) => ({
                label: statusMeta[status].label,
                value: status,
              }))}
            />
            <SelectInput
              label="优先级"
              value={form.priority}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  priority: value as ApplicationFormData['priority'],
                }))
              }
              options={Object.entries(priorityMeta).map(([value, meta]) => ({
                label: meta.label,
                value,
              }))}
            />
            <SelectInput
              label="岗位意愿"
              value={form.interest}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  interest: value as ApplicationFormData['interest'],
                }))
              }
              options={Object.entries(interestMeta).map(([value, meta]) => ({
                label: meta.label,
                value,
              }))}
            />
            <SelectInput
              label="来源"
              value={form.source}
              onChange={(value) => setForm((current) => ({ ...current, source: value }))}
              options={sourceOptions.map((item) => ({ label: item, value: item }))}
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <TextInput
              label="截止日期"
              type="date"
              value={form.deadline}
              onChange={(value) => setForm((current) => ({ ...current, deadline: value }))}
            />
            <TextInput
              label="下一步动作"
              value={form.nextAction.title}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  nextAction: { ...current.nextAction, title: value },
                }))
              }
              required
            />
            <TextInput
              label="动作日期"
              type="date"
              value={form.nextAction.dueDate}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  nextAction: { ...current.nextAction, dueDate: value },
                }))
              }
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <TextInput
              label="薪资范围"
              value={form.salaryRange}
              onChange={(value) => setForm((current) => ({ ...current, salaryRange: value }))}
            />
            <TextInput
              label="标签（用逗号分隔）"
              value={form.tags.join(', ')}
              onChange={(value) =>
                setForm((current) => ({
                  ...current,
                  tags: value
                    .split(',')
                    .map((tag) => tag.trim())
                    .filter(Boolean),
                }))
              }
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <TextAreaInput
              label="岗位判断"
              value={form.summary}
              onChange={(value) => setForm((current) => ({ ...current, summary: value }))}
              rows={4}
            />
            <TextAreaInput
              label="备注/复盘"
              value={form.notes}
              onChange={(value) => setForm((current) => ({ ...current, notes: value }))}
              rows={4}
            />
          </div>

          <div className="glass-panel bg-white/72">
            <p className="eyebrow">Materials</p>
            <h3 className="mt-2 text-lg font-semibold">材料准备状态</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {form.materials.map((material, index) => (
                <SelectInput
                  key={material.id}
                  label={material.name}
                  value={material.status}
                  onChange={(value) =>
                    handleMaterialChange(index, value as MaterialItem['status'])
                  }
                  options={Object.entries(materialStatusMeta).map(([value, meta]) => ({
                    label: meta.label,
                    value,
                  }))}
                />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200/80 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-white/80 px-4 py-2 text-sm font-medium text-[var(--ink)] ring-1 ring-black/5"
            >
              取消
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-teal-700/20"
            >
              {mode === 'create' ? '创建岗位' : '保存修改'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function TextInput({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: React.HTMLInputTypeAttribute
  required?: boolean
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-[var(--ink)]">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border-none bg-white/85 px-4 py-3 text-sm outline-none ring-1 ring-black/5 placeholder:text-[var(--muted)] focus:ring-2 focus:ring-teal-500/30"
      />
    </label>
  )
}

function TextAreaInput({
  label,
  value,
  onChange,
  rows,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  rows: number
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-[var(--ink)]">{label}</span>
      <textarea
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-[24px] border-none bg-white/85 px-4 py-3 text-sm leading-7 outline-none ring-1 ring-black/5 placeholder:text-[var(--muted)] focus:ring-2 focus:ring-teal-500/30"
      />
    </label>
  )
}

function SelectInput({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: Array<{ label: string; value: string }>
  onChange: (value: string) => void
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-[var(--ink)]">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-2xl border-none bg-white/85 px-4 py-3 text-sm outline-none ring-1 ring-black/5 focus:ring-2 focus:ring-teal-500/30"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

function resolveDropTarget(applications: Application[], overId: string) {
  if (overId.startsWith('column-')) {
    return {
      status: overId.replace('column-', '') as BoardStatus,
      itemId: undefined,
    }
  }

  const overApplication = applications.find((application) => application.id === overId)
  if (!overApplication) {
    return null
  }

  return {
    status: overApplication.status,
    itemId: overApplication.id,
  }
}

export default App
