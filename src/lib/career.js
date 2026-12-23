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

export const companies = profile.jobs.map((job) => job.company)
