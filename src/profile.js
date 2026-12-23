// Edit this file to update the site's content.
// Each job lists its roles newest first.
export const profile = {
  name: 'Ian Wesley Armstrong',
  location: 'Brooklyn, NY',
  role: 'Software engineer',
  // In the order they feed into each other.
  interests: [
    { title: 'Infrastructure as Code', body: 'Big systems outgrow manual setup. Code you can rebuild, review, and roll back.' },
    { title: 'Data Quality', body: 'Every model and decision inherits its data. Quality has to hold at every layer.' },
    { title: 'AI Research', body: 'RL environments, and the data feedback loops that improve them.' },
    { title: 'Observability', body: 'More moving parts, more ways to fail. Seeing inside infrastructure and agents shows why.' },
  ],
  education: [
    {
      school: 'Kansas State University',
      detail: 'B.S. Computer Science, minor in Statistics and Mathematics',
      years: '2017 — 2021',
    },
    { school: 'Czech Technical University in Prague', detail: 'Exchange term, Information Technology', years: '2019' },
  ],
  // How this site is built. Plain facts, one line each.
  colophon: [
    { title: 'Build', body: 'React, Vite, Tailwind and d3. Static, on GitHub Pages.' },
    { title: 'Type', body: 'Archivo for the name, Inter Tight for text, JetBrains Mono for labels.' },
    { title: 'Timeline', body: 'A Q-learning agent learns a path through the roles on each visit. Click a role to take it out.' },
    { title: 'Traces', body: 'Each action on the page is recorded as a trace in the side panel. Ctrl+B opens it.' },
    { title: 'Theme', body: 'The theme switch shows a plan of the colour changes and waits for a yes.' },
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
