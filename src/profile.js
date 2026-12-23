// Edit this file to update the site's content.
// Each job lists its roles newest first.
export const profile = {
  name: 'Ian Wesley Armstrong',
  location: 'Brooklyn, NY',
  role: 'Software engineer',
  now: [
    'Founding engineer at a stealth startup building RL environments.',
    'The environments, the infrastructure they run on, the data they produce, and the tooling to see inside them.',
  ],
  stack: [
    { area: 'Languages', tools: 'Python, Go, TypeScript (React), SQL' },
    { area: 'Systems', tools: 'Bazel, gRPC, Kata Containers (sandboxing)' },
    { area: 'Infrastructure', tools: 'Kubernetes, OpenTofu / Terraform, Argo CD, AWS' },
    { area: 'Data', tools: 'Postgres, ClickHouse, Snowflake, DuckDB, Iceberg, dbt, Airflow, Dagster' },
    { area: 'Observability', tools: 'Prometheus, Grafana, OpenTelemetry, Loki, Tempo' },
  ],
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
    { school: 'Czech Technical University in Prague', detail: 'Exchange term, Statistics', years: '2019' },
  ],
  links: [
    { label: 'GitHub', href: 'https://github.com/ianwesleyarmstrong' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ianwesleyarmstrong/' },
  ],
  jobs: [
    {
      company: 'Stealth',
      roles: [{ title: 'Founding Engineer / Member of Technical Staff', start: 'Nov 2026', end: 'Present' }],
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
