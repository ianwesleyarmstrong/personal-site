import { profile } from './profile.js'

const YEAR = new Date().getFullYear()

function Job({ company, roles }) {
  const first = roles[roles.length - 1]
  const last = roles[0]
  const multi = roles.length > 1
  return (
    <li>
      <div className="row">
        <h3>{company}</h3>
        <span className="dates">
          {first.start} – {last.end}
        </span>
      </div>
      <ul className={multi ? 'roles multi' : 'roles'}>
        {roles.map((role) => (
          <li key={role.start} className="row">
            <span>{role.title}</span>
            {multi && (
              <span className="dates">
                {role.start} – {role.end}
              </span>
            )}
          </li>
        ))}
      </ul>
    </li>
  )
}

export default function App() {
  const { name, tagline, bio, links, jobs } = profile
  return (
    <main>
      <header>
        <h1>{name}</h1>
        <p className="tagline">{tagline}</p>
        {bio && <p>{bio}</p>}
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
            <Job key={job.company} {...job} />
          ))}
        </ol>
      </section>

      <footer>
        © {YEAR} {name}
      </footer>
    </main>
  )
}
