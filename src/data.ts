import {
  differenceInCalendarDays,
  format,
  isValid,
  parseISO,
  startOfToday,
} from 'date-fns'
import { zhCN } from 'date-fns/locale'
import type {
  Application,
  ApplicationFilters,
  ApplicationFormData,
  BoardStatus,
  CalendarEvent,
  InterestLevel,
  MaterialItem,
  MaterialStatus,
  Priority,
  UrgencyLevel,
} from './types'

export const statusOrder: BoardStatus[] = [
  'wishlist',
  'ready',
  'applied',
  'assessment',
  'interview',
  'offer',
  'closed',
]

export const statusMeta: Record<
  BoardStatus,
  { label: string; description: string; accent: string }
> = {
  wishlist: {
    label: '感兴趣',
    description: '还在筛选岗位，先占坑',
    accent: 'from-slate-500/25 to-slate-400/10',
  },
  ready: {
    label: '待投递',
    description: '材料待补齐或待定制',
    accent: 'from-amber-500/30 to-orange-400/10',
  },
  applied: {
    label: '已投递',
    description: '等待反馈或补材料',
    accent: 'from-sky-500/25 to-cyan-400/10',
  },
  assessment: {
    label: '笔试/测评',
    description: '在线测评、笔试或作业',
    accent: 'from-violet-500/25 to-fuchsia-400/10',
  },
  interview: {
    label: '面试中',
    description: '多轮面试推进中',
    accent: 'from-emerald-500/25 to-teal-400/10',
  },
  offer: {
    label: 'Offer/终面',
    description: '接近录用，重点决策',
    accent: 'from-rose-500/25 to-orange-400/10',
  },
  closed: {
    label: '已结束',
    description: '归档复盘，沉淀经验',
    accent: 'from-zinc-500/25 to-zinc-400/10',
  },
}

export const priorityMeta: Record<
  Priority,
  { label: string; tone: string }
> = {
  high: { label: '高优先级', tone: 'bg-rose-500/12 text-rose-700 ring-rose-500/20' },
  medium: {
    label: '中优先级',
    tone: 'bg-amber-500/12 text-amber-700 ring-amber-500/20',
  },
  low: { label: '低优先级', tone: 'bg-slate-500/12 text-slate-700 ring-slate-500/20' },
}

export const interestMeta: Record<
  InterestLevel,
  { label: string; tone: string }
> = {
  dream: { label: '冲刺岗位', tone: 'bg-emerald-500/12 text-emerald-700 ring-emerald-500/20' },
  match: { label: '主申岗位', tone: 'bg-sky-500/12 text-sky-700 ring-sky-500/20' },
  fallback: { label: '保底岗位', tone: 'bg-zinc-500/12 text-zinc-700 ring-zinc-500/20' },
}

export const materialStatusMeta: Record<
  MaterialStatus,
  { label: string; tone: string }
> = {
  missing: { label: '未准备', tone: 'text-rose-700' },
  preparing: { label: '准备中', tone: 'text-amber-700' },
  ready: { label: '已完成', tone: 'text-sky-700' },
  submitted: { label: '已提交', tone: 'text-emerald-700' },
}

export const sourceOptions = [
  '官网投递',
  '内推',
  'BOSS直聘',
  '牛客',
  'LinkedIn',
  '学校双选会',
]

const baseMaterials = ['简历', '作品集', '成绩单', '证书/证明']

const createMaterials = (statuses: MaterialStatus[]): MaterialItem[] =>
  baseMaterials.map((name, index) => ({
    id: `${name}-${index}`,
    name,
    status: statuses[index] ?? 'missing',
  }))

const createSeedApplication = (
  application: Omit<Application, 'id'>,
  id: string,
): Application => ({
  ...application,
  id,
})

export const seedApplications: Application[] = [
  createSeedApplication(
    {
      company: '美团',
      role: '商业分析实习生',
      location: '北京',
      source: '官网投递',
      industry: '本地生活',
      salaryRange: '250-300/天',
      summary: '核心关注数据分析能力、业务理解和跨团队协同。',
      notes: '测评题完成后准备模拟 case interview。',
      tags: ['数据分析', '本地生活', '重点跟进'],
      status: 'assessment',
      priority: 'high',
      interest: 'dream',
      deadline: '2026-04-22',
      nextAction: {
        title: '完成在线测评并复盘错题',
        dueDate: '2026-04-18',
        type: 'task',
      },
      materials: createMaterials(['submitted', 'ready', 'submitted', 'submitted']),
      timeline: [
        { id: 'mt-1', date: '2026-04-12', title: '完成网申并提交简历' },
        { id: 'mt-2', date: '2026-04-16', title: '收到在线测评邀请' },
      ],
      lastUpdated: '2026-04-16',
      sortOrder: 0,
    },
    'mt-analysis',
  ),
  createSeedApplication(
    {
      company: '字节跳动',
      role: '产品经理实习生',
      location: '北京',
      source: '内推',
      industry: '互联网',
      salaryRange: '350-400/天',
      summary: '聚焦增长方向，重视用户洞察和结构化表达。',
      notes: '一面前补一页增长案例，准备反问问题。',
      tags: ['增长', '产品', '高匹配'],
      status: 'interview',
      priority: 'high',
      interest: 'dream',
      deadline: '2026-04-28',
      nextAction: {
        title: '参加一面',
        dueDate: '2026-04-21',
        type: 'interview',
      },
      materials: createMaterials(['submitted', 'submitted', 'ready', 'submitted']),
      timeline: [
        { id: 'byt-1', date: '2026-04-10', title: '内推完成' },
        { id: 'byt-2', date: '2026-04-15', title: 'HR 约面确认' },
      ],
      lastUpdated: '2026-04-15',
      sortOrder: 0,
    },
    'byt-pm',
  ),
  createSeedApplication(
    {
      company: '腾讯',
      role: '产品策划实习生',
      location: '深圳',
      source: '官网投递',
      industry: '互联网',
      salaryRange: '280-320/天',
      summary: '已进入 offer 决策阶段，需要权衡城市与业务方向。',
      notes: '对比美团与腾讯 offer，关注转正率和团队带教。',
      tags: ['offer', '决策中'],
      status: 'offer',
      priority: 'high',
      interest: 'match',
      deadline: '2026-04-20',
      nextAction: {
        title: '确认是否接受 offer',
        dueDate: '2026-04-20',
        type: 'offer',
      },
      materials: createMaterials(['submitted', 'submitted', 'submitted', 'submitted']),
      timeline: [
        { id: 'tx-1', date: '2026-04-06', title: '完成终面' },
        { id: 'tx-2', date: '2026-04-14', title: '收到口头 offer' },
      ],
      lastUpdated: '2026-04-14',
      sortOrder: 0,
    },
    'tx-product',
  ),
  createSeedApplication(
    {
      company: '小红书',
      role: '用户研究实习生',
      location: '上海',
      source: 'BOSS直聘',
      industry: '内容社区',
      salaryRange: '220-260/天',
      summary: '方向匹配，当前处于等待反馈阶段。',
      notes: '若三天内无反馈，补发跟进邮件。',
      tags: ['用户研究', '内容社区'],
      status: 'applied',
      priority: 'medium',
      interest: 'match',
      deadline: '2026-04-25',
      nextAction: {
        title: '发送跟进邮件',
        dueDate: '2026-04-22',
        type: 'task',
      },
      materials: createMaterials(['submitted', 'submitted', 'ready', 'submitted']),
      timeline: [
        { id: 'xhs-1', date: '2026-04-11', title: '完成投递' },
      ],
      lastUpdated: '2026-04-11',
      sortOrder: 0,
    },
    'xhs-uxr',
  ),
  createSeedApplication(
    {
      company: '快手',
      role: '内容运营实习生',
      location: '北京',
      source: '牛客',
      industry: '短视频',
      salaryRange: '200-240/天',
      summary: '岗位要求明确，需要补充针对内容增长的项目经历。',
      notes: '今晚把简历项目经历改成 STAR 结构。',
      tags: ['运营', '简历待定制'],
      status: 'ready',
      priority: 'medium',
      interest: 'match',
      deadline: '2026-04-19',
      nextAction: {
        title: '定制简历并提交',
        dueDate: '2026-04-18',
        type: 'deadline',
      },
      materials: createMaterials(['preparing', 'ready', 'ready', 'submitted']),
      timeline: [
        { id: 'ks-1', date: '2026-04-17', title: '从收藏转入待投递' },
      ],
      lastUpdated: '2026-04-17',
      sortOrder: 0,
    },
    'ks-ops',
  ),
  createSeedApplication(
    {
      company: '哔哩哔哩',
      role: '内容策略实习生',
      location: '上海',
      source: 'LinkedIn',
      industry: '内容平台',
      salaryRange: '180-220/天',
      summary: '兴趣高，但岗位仍在评估，先保留观察。',
      notes: '关注业务组是否更偏内容运营还是商业化。',
      tags: ['内容策略', '继续观察'],
      status: 'wishlist',
      priority: 'low',
      interest: 'dream',
      deadline: '2026-05-03',
      nextAction: {
        title: '确认岗位方向后决定是否投递',
        dueDate: '2026-04-24',
        type: 'task',
      },
      materials: createMaterials(['ready', 'ready', 'ready', 'ready']),
      timeline: [
        { id: 'bili-1', date: '2026-04-16', title: '收藏岗位' },
      ],
      lastUpdated: '2026-04-16',
      sortOrder: 0,
    },
    'bili-content',
  ),
  createSeedApplication(
    {
      company: '京东',
      role: '供应链运营实习生',
      location: '北京',
      source: '学校双选会',
      industry: '零售',
      salaryRange: '180-220/天',
      summary: '投递完成，等待业务面试安排。',
      notes: '可同步准备供应链效率提升案例。',
      tags: ['供应链', '待反馈'],
      status: 'applied',
      priority: 'medium',
      interest: 'fallback',
      deadline: '2026-04-30',
      nextAction: {
        title: '准备业务案例',
        dueDate: '2026-04-23',
        type: 'task',
      },
      materials: createMaterials(['submitted', 'missing', 'submitted', 'submitted']),
      timeline: [
        { id: 'jd-1', date: '2026-04-13', title: '线下双选会提交简历' },
      ],
      lastUpdated: '2026-04-13',
      sortOrder: 1,
    },
    'jd-supply',
  ),
  createSeedApplication(
    {
      company: '阿里巴巴',
      role: '商业运营培训生',
      location: '杭州',
      source: '官网投递',
      industry: '电商',
      salaryRange: '面议',
      summary: '已结束，保留复盘信息供后续改简历。',
      notes: '被拒可能因为项目经历偏数据、业务闭环表达不够。',
      tags: ['复盘样例'],
      status: 'closed',
      priority: 'low',
      interest: 'fallback',
      deadline: '2026-04-10',
      nextAction: {
        title: '整理面试复盘',
        dueDate: '2026-04-12',
        type: 'task',
      },
      materials: createMaterials(['submitted', 'submitted', 'submitted', 'submitted']),
      timeline: [
        { id: 'ali-1', date: '2026-04-02', title: '完成一面' },
        { id: 'ali-2', date: '2026-04-09', title: '收到拒信并记录原因' },
      ],
      lastUpdated: '2026-04-09',
      sortOrder: 0,
    },
    'ali-op',
  ),
]

export const defaultFilters: ApplicationFilters = {
  search: '',
  priority: 'all',
  urgency: 'all',
  source: 'all',
}

export const createEmptyFormData = (): ApplicationFormData => ({
  company: '',
  role: '',
  location: '北京',
  source: sourceOptions[0],
  industry: '互联网',
  salaryRange: '',
  summary: '',
  notes: '',
  tags: [],
  status: 'ready',
  priority: 'medium',
  interest: 'match',
  deadline: '',
  nextAction: {
    title: '',
    dueDate: '',
    type: 'task',
  },
  materials: createMaterials(['preparing', 'missing', 'missing', 'missing']),
})

const parseDate = (value: string) => {
  if (!value) {
    return null
  }

  const parsed = parseISO(value)
  return isValid(parsed) ? parsed : null
}

export const formatDateLabel = (value: string, pattern = 'M月d日') => {
  const parsed = parseDate(value)
  return parsed ? format(parsed, pattern, { locale: zhCN }) : '待定'
}

export const getDaysUntil = (value: string) => {
  const parsed = parseDate(value)
  return parsed ? differenceInCalendarDays(parsed, startOfToday()) : null
}

export const getFocusDate = (application: Application) => {
  const candidates = [application.nextAction.dueDate, application.deadline]
    .map(parseDate)
    .filter((value): value is Date => value !== null)

  if (!candidates.length) {
    return null
  }

  return candidates.sort((left, right) => left.getTime() - right.getTime())[0]
}

export const getUrgencyLevel = (application: Application): UrgencyLevel => {
  if (application.status === 'closed') {
    return 'normal'
  }

  const focusDate = getFocusDate(application)
  if (!focusDate) {
    return 'normal'
  }

  const days = differenceInCalendarDays(focusDate, startOfToday())

  if (days <= 1) {
    return 'critical'
  }

  if (days <= 5) {
    return 'soon'
  }

  return 'normal'
}

export const urgencyMeta: Record<
  UrgencyLevel,
  { label: string; tone: string }
> = {
  critical: {
    label: '高风险',
    tone: 'bg-rose-500/12 text-rose-700 ring-rose-500/20',
  },
  soon: {
    label: '需跟进',
    tone: 'bg-amber-500/12 text-amber-700 ring-amber-500/20',
  },
  normal: {
    label: '平稳',
    tone: 'bg-emerald-500/12 text-emerald-700 ring-emerald-500/20',
  },
}

export const getMaterialCompletion = (materials: MaterialItem[]) => {
  if (!materials.length) {
    return 0
  }

  const completed = materials.filter((item) =>
    ['ready', 'submitted'].includes(item.status),
  ).length

  return Math.round((completed / materials.length) * 100)
}

export const getRiskFlags = (application: Application) => {
  const riskFlags: string[] = []
  const daysUntilDeadline = getDaysUntil(application.deadline)
  const daysUntilAction = getDaysUntil(application.nextAction.dueDate)
  const completion = getMaterialCompletion(application.materials)
  const daysSinceUpdate = getDaysUntil(application.lastUpdated)

  if (daysUntilDeadline !== null && daysUntilDeadline < 0 && application.status !== 'closed') {
    riskFlags.push('截止日期已过')
  }

  if (daysUntilAction !== null && daysUntilAction < 0 && application.status !== 'closed') {
    riskFlags.push('下一步已逾期')
  }

  if (completion < 75 && ['wishlist', 'closed'].every((status) => status !== application.status)) {
    riskFlags.push('材料未齐')
  }

  if (daysSinceUpdate !== null && daysSinceUpdate <= -7 && application.status !== 'closed') {
    riskFlags.push('超过 7 天未更新')
  }

  return riskFlags
}

export const filterApplications = (
  applications: Application[],
  filters: ApplicationFilters,
) => {
  const keyword = filters.search.trim().toLowerCase()

  return applications.filter((application) => {
    const searchable = [
      application.company,
      application.role,
      application.location,
      application.source,
      application.industry,
      application.summary,
      application.notes,
      application.tags.join(' '),
    ]
      .join(' ')
      .toLowerCase()

    if (keyword && !searchable.includes(keyword)) {
      return false
    }

    if (filters.priority !== 'all' && application.priority !== filters.priority) {
      return false
    }

    if (filters.urgency !== 'all' && getUrgencyLevel(application) !== filters.urgency) {
      return false
    }

    if (filters.source !== 'all' && application.source !== filters.source) {
      return false
    }

    return true
  })
}

export const sortApplications = (applications: Application[]) =>
  [...applications].sort((left, right) => {
    const statusGap =
      statusOrder.indexOf(left.status) - statusOrder.indexOf(right.status)

    if (statusGap !== 0) {
      return statusGap
    }

    return left.sortOrder - right.sortOrder
  })

export const getStageCounts = (applications: Application[]) =>
  statusOrder.map((status) => ({
    status,
    count: applications.filter((application) => application.status === status).length,
  }))

export const getUpcomingApplications = (applications: Application[]) =>
  [...applications]
    .filter((application) => application.status !== 'closed')
    .sort((left, right) => {
      const leftDate = getFocusDate(left)?.getTime() ?? Number.MAX_SAFE_INTEGER
      const rightDate = getFocusDate(right)?.getTime() ?? Number.MAX_SAFE_INTEGER
      return leftDate - rightDate
    })
    .slice(0, 5)

export const getUrgentApplications = (applications: Application[]) =>
  applications
    .filter((application) => getUrgencyLevel(application) !== 'normal')
    .sort((left, right) => {
      const leftDays = getDaysUntil(left.nextAction.dueDate) ?? Number.MAX_SAFE_INTEGER
      const rightDays = getDaysUntil(right.nextAction.dueDate) ?? Number.MAX_SAFE_INTEGER
      return leftDays - rightDays
    })

export const getCalendarEvents = (applications: Application[]): CalendarEvent[] =>
  applications.flatMap((application) => {
    const events: CalendarEvent[] = []

    if (application.deadline) {
      events.push({
        id: `${application.id}-deadline`,
        applicationId: application.id,
        date: application.deadline,
        title: `${application.company} - ${application.role}`,
        label: '截止日',
        tone: 'warning',
      })
    }

    if (application.nextAction.dueDate) {
      events.push({
        id: `${application.id}-action`,
        applicationId: application.id,
        date: application.nextAction.dueDate,
        title: `${application.company} - ${application.nextAction.title}`,
        label:
          application.nextAction.type === 'interview'
            ? '面试'
            : application.nextAction.type === 'offer'
              ? 'Offer 决策'
              : '待办',
        tone:
          application.nextAction.type === 'offer'
            ? 'success'
            : application.nextAction.type === 'interview'
              ? 'accent'
              : 'warning',
      })
    }

    return events
  })

export const getConversionMetrics = (applications: Application[]) => {
  const total = applications.filter((application) => application.status !== 'wishlist').length
  const interview = applications.filter((application) => application.status === 'interview').length
  const offer = applications.filter((application) => application.status === 'offer').length
  const closed = applications.filter((application) => application.status === 'closed').length

  return {
    total,
    interviewRate: total ? Math.round((interview / total) * 100) : 0,
    offerRate: total ? Math.round((offer / total) * 100) : 0,
    closureRate: total ? Math.round((closed / total) * 100) : 0,
  }
}

export const getAverageMaterialCompletion = (applications: Application[]) => {
  if (!applications.length) {
    return 0
  }

  const total = applications.reduce(
    (sum, application) => sum + getMaterialCompletion(application.materials),
    0,
  )

  return Math.round(total / applications.length)
}
