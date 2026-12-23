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

const PAST = [
  { fill: 'var(--rams-stone)', mark: 'var(--rams-graphite)', shape: 'grille' },
  { fill: 'var(--rams-stone)', mark: 'var(--rams-graphite)', shape: 'ring' },
  { fill: 'var(--rams-graphite)', mark: 'var(--background)', shape: 'dial' },
]
const CURRENT = { fill: 'var(--rams-orange)', mark: 'var(--background)', shape: 'key' }
const currentCompany = roles.find((r) => r.current)?.company

export const lookFor = (company) =>
  company === currentCompany ? CURRENT : PAST[companies.indexOf(company) % PAST.length]
