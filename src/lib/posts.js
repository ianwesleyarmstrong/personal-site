import { marked } from 'marked'

// Every src/content/<section>/<slug>.md, read at build time.
const files = import.meta.glob('/src/content/*/*.md', { query: '?raw', import: 'default', eager: true })

// Front matter is simple `key: value` lines between `---` fences.
function parse(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  const meta = {}
  for (const line of match ? match[1].split(/\r?\n/) : []) {
    const i = line.indexOf(':')
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')
  }
  return { meta, body: match ? raw.slice(match[0].length) : raw }
}

const posts = Object.entries(files)
  .map(([path, raw]) => {
    const [, section, slug] = path.match(/\/content\/([^/]+)\/([^/]+)\.md$/)
    const { meta, body } = parse(raw)
    return { section, slug, title: meta.title || slug, date: meta.date || '', draft: meta.draft === 'true', body }
  })
  .filter((post) => import.meta.env.DEV || !post.draft)
  .sort((a, b) => b.date.localeCompare(a.date))

export const postsIn = (section) => posts.filter((post) => post.section === section)
export const findPost = (section, slug) => posts.find((post) => post.section === section && post.slug === slug)
export const renderPost = (post) => marked.parse(post.body)

export const formatDate = (date) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : ''
