import { timeParse } from 'd3'
import { profile } from '@/profile.js'

const parseMonth = timeParse('%b %Y')
const toDate = (label) => (label === 'Present' ? new Date() : parseMonth(label))

// One flat, newest-first list of roles with real dates, shared by the chart and the list.
export const roles = profile.jobs.flatMap((job) =>
  job.roles.map((role) => ({
    ...role,
    id: `${job.company}:${role.start}`,
    company: job.company,
    from: toDate(role.start),
    to: toDate(role.end),
    current: role.end === 'Present',
  })),
)

// Oldest first, so the chart reads top-down through time.
export const companies = profile.jobs.map((job) => job.company).reverse()

const currentCompany = roles.find((r) => r.current)?.company

// Light grey for past companies, solid ink for the current one.
export const blockFill = (company) => (company === currentCompany ? 'var(--block-current)' : 'var(--block)')
