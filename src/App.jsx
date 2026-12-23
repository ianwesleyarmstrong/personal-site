import { profile } from './profile.js'

const YEAR = new Date().getFullYear()


export default function App() {
  const { name, tagline, bio, links, jobs } = profile
  return (
    <main>
      <header>
        <h1>{name}</h1>
        <p className="tagline">{tagline}</p>
        <p>{bio}</p>
        <nav>
          {links.map((link) => (
            <a key={link.label} href={link.href}>
              {link.label}
            </a>
          ))}
        </nav>
      </header>

      <section>
        <h2>Experience</h2>
        <ol className="jobs">
          {jobs.map((job) => (
            <li key={`${job.company}-${job.start}`}>
              <span className="dates">
                {job.start} – {job.end}
              </span>
              <div>
                <h3>
                  {job.role} <span className="company">· {job.company}</span>
                </h3>
                <p>{job.summary}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <footer>© {YEAR} {name}</footer>
    </main>
  )
}
