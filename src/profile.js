// Edit this file to update the site's content.
// Each job lists its roles newest first.
export const profile = {
  name: 'Ian Wesley Armstrong',
  location: 'New York City',
  role: 'Software engineer',
  interests: [
    { title: 'RL environments and evals', body: 'Building RL environments and evals for agents.' },
    { title: 'ML systems', body: 'Observability for ML systems.' },
    { title: 'Infrastructure as code', body: 'Kubernetes, GitOps and observability, applied to agentic systems.' },
    { title: 'Data engineering', body: 'Data engineering as the foundation for AI engineering.' },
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
