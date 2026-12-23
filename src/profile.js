// Edit this file to update the site's content.
// Each job lists its roles newest first.
export const profile = {
  name: 'Ian Wesley Armstrong',
  location: 'New York City',
  role: 'Software engineer',
  interests: [
    { title: 'Observability', body: 'Understanding agents and systems.' },
    { title: 'Infrastructure as code', body: 'Kubernetes, and how it enables distributed systems.' },
    { title: 'Data quality', body: 'Schemas, and how good-quality data feeds into other systems.' },
    {
      title: 'ML / RL',
      body: 'RL environments and NLP. Building systems and platforms for data-driven decisions at scale, and RL environment quality.',
    },
  ],
  links: [
    { label: 'GitHub', href: 'https://github.com/ianwesleyarmstrong' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ianwesleyarmstrong/' },
  ],
  jobs: [
    {
      company: 'Stealth',
      roles: [{ title: 'Member of Technical Staff', start: 'Nov 2026', end: 'Present' }],
    },
    {
      company: 'DoorDash',
      roles: [
        { title: 'Senior AI Engineer', start: 'Oct 2026', end: 'Nov 2026' },
        { title: 'AI Engineer', start: 'Apr 2025', end: 'Oct 2026' },
        { title: 'Data Engineer', start: 'Jan 2024', end: 'Apr 2025' },
      ],
    },
    {
      company: 'Revelio Labs',
      roles: [{ title: 'Senior Data Infrastructure Engineer', start: 'Sep 2022', end: 'Dec 2023' }],
    },
    {
      company: 'Progressive Insurance',
      roles: [{ title: 'Software Engineer, Data Platform', start: 'Oct 2021', end: 'Sep 2022' }],
    },
  ],
}
