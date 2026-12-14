import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom';
import {
    ArrowRight,
    ArrowUpRight,
    Code2,
    Github,
    Linkedin,
    Moon,
    Sun,
    Download,
    Cpu,
    Layers,
    Cloud,
    GraduationCap,
    Award,
    ChartNoAxesColumnIncreasing,
    Menu,
    X,
    FileText,
    Terminal,
    Mail
} from 'lucide-react';
import { asset, readEntries, safeLink, supabase } from './api';
import { Entry, Kind, names } from './types';
import Admin from './Admin';
import TechIcon from './TechIcon';

const navigation = [
    ['Home', '/'],
    ['Projects', '/projects'],
    ['Skills', '/skills'],
    ['Experience', '/experience'],
    ['Research', '/research'],
    ['Education', '/education'],
    ['Certifications', '/certifications'],
    ['Achievements', '/achievements'],
    ['Contact', '/contact']
];
const ext = (url: string, label: string, cls = 'text-link') => safeLink(url) ? <a
    className={cls}
    href={safeLink(url)}
    target="_blank"
    rel="noopener noreferrer"
>
    {label} <ArrowUpRight size={15} />
</a> : null;
const attachment = (p: string, label = 'View document') => p ? <a
    className="text-link"
    href={asset(p)}
    target="_blank"
    rel="noopener noreferrer"
>
    <FileText size={16} />
    {label}
</a> : null;

function Tags({ tags }: { tags: string[] }) {
    return <div className="tags">{tags.map((t, i) => <span key={i}>{t}</span>)}</div>
}

function ProjectCard({ item }: { item: Entry }) {
    return <article className="project-card">
        <Link className="project-image" to={'/projects/' + item.id}>
            {
                item.image_path ? <img
                    src={asset(item.image_path)}
                    alt={item.title + ' application screenshot'}
                    loading="lazy"
                /> : <div className="project-placeholder">
                    <Terminal size={30} />
                    <span>{item.subtitle || 'AI / ML'}</span>
                    <strong>{item.title}</strong>
                    <small>Project overview</small>
                </div>
            }
        </Link>
        <div className="project-body">
            <Link className="project-title" to={'/projects/' + item.id}>{item.title}</Link>
            <p>{item.description}</p>
            <Tags tags={item.tags} />
            <div className="card-actions">
                {ext(item.link, 'GitHub')}
                {ext(item.secondary_link, 'Demo')}
                <Link className="text-link" to={'/projects/' + item.id}>Details <ArrowRight size={14} />
                </Link>
            </div>
        </div>
    </article>
}

function Heading({ eyebrow, title, description }: {
    eyebrow: string;
    title: string;
    description?: string
}) {
    return <div className="page-heading">
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <i className="green-line" />
        {description && <p>{description}</p>}
    </div>
}

function EntryCard({ item }: { item: Entry }) {
    return <article className="entry-card">
        {item.image_path && <img
            className="entry-image"
            src={asset(item.image_path)}
            alt={item.title}
            loading="lazy"
        />}
        <div>
            <span className="eyebrow">{item.subtitle}</span>
            <h2>{item.title}</h2>
            <p className="preline">{item.description}</p>
            <Tags tags={item.tags} />
            <div className="card-actions">
                {ext(item.link, item.kind === 'certification' ? 'Verify certificate' : item.kind === 'research' ? 'Read publication' : 'Learn more')}
                {ext(item.secondary_link, 'Related link')}
                {attachment(item.file_path)}
            </div>
        </div>
    </article>
}

function Home({ entries, profile }: {
    entries: Entry[];
    profile: Entry | undefined
}) {
    const pick = (kind: Kind) => entries.filter(e => e.kind === kind);
    const projects = pick('project');
    const featured = projects.filter(e => e.featured).slice(0, 3);
    return <>
        <section className="hero">
            <div className="mountain" aria-hidden="true" />
            <div className="hero-copy">
                <span className="eyebrow">{profile?.subtitle || 'AI / ML PORTFOLIO'}</span>
                <h1>{profile?.title || 'M.S. Dawngliana Fanai'}</h1>
                <p>{profile?.description}</p>
                <div className="hero-buttons">
                    <Link className="btn primary" to="/projects">View Projects <ArrowRight size={19} />
                    </Link>
                    {
                        profile && safeLink(profile.link) && <a
                            className="btn outline"
                            href={safeLink(profile.link)}
                            target="_blank"
                            rel="noreferrer"
                        >
                            <Github size={19} /> GitHub</a>
                    }
                </div>
            </div>
            <div className="hero-focus">
                {
                    [
                        { icon: Cpu, title: 'AI / ML', sub: 'Modeling · Training · Evaluation' },
                        { icon: Layers, title: 'GenAI / LLMs', sub: 'RAG · NLP · Applications' },
                        { icon: Cloud, title: 'MLOps', sub: 'Deployment · Monitoring' }
                    ].map(({ icon: Icon, title, sub }) => <div key={title}>
                        <Icon size={29} />
                        <span>
                            <b>{title}</b>
                            <small>{sub}</small>
                        </span>
                    </div>)
                }
            </div>
        </section>
        <main className="home-body">
            {
                projects.length > 0 && <section className="featured">
                    <div className="section-intro">
                        <h2>Featured{' '}<br />Projects</h2>
                        <i className="green-line" />
                        <p>Practical applications of AI/ML and software engineering.</p>
                        <Link className="btn neutral" to="/projects">View All Projects <ArrowRight size={16} />
                        </Link>
                    </div>
                    <div className="project-grid">
                        {(featured.length ? featured : projects.slice(0, 3)).map(e => <ProjectCard key={e.id} item={e} />)}
                        {!projects.length && <p>No projects published yet.</p>}
                    </div>
                </section>
            }
            {
                pick('skill').length > 0 && <section className="stack-strip">
                    <div>
                        <h2>Tech Stack</h2>
                        <p>Tools and technologies I work with.</p>
                    </div>
                    <div className="stack-items">
                        {
                            pick('skill').slice(0, 9).map(e => <Link to="/skills" key={e.id}>
                                <TechIcon name={e.title} />
                                <span>{e.title}</span>
                            </Link>)
                        }
                    </div>
                </section>
            }
            <section className="bottom-grid">
                {
                    pick('education').length > 0 && <div>
                        <h2>
                            <GraduationCap /> Education</h2>
                        {
                            pick('education').slice(0, 1).map(e => <div key={e.id}>
                                <strong>{e.title}</strong>
                                <p>{e.subtitle}</p>
                                <p>{e.description}</p>
                            </div>)
                        }
                        <Link className="text-link" to="/education">Education <ArrowRight size={14} />
                        </Link>
                    </div>
                }
                {
                    pick('certification').length > 0 && <div>
                        <h2>
                            <Award /> Key Certifications</h2>
                        {pick('certification').slice(0, 3).map(e => <p key={e.id}>{e.title}</p>)}
                        <Link className="text-link" to="/certifications">All certificates <ArrowRight size={14} />
                        </Link>
                    </div>
                }
                <div>
                    <h2>
                        <ChartNoAxesColumnIncreasing /> Highlights</h2>
                    <div className="stats">
                        {
                            [
                                ['Projects', projects.length],
                                ['Certificates', pick('certification').length],
                                ['Research', pick('research').length]
                            ].map(([label, n]) => <div key={label}>
                                <strong>{n}</strong>
                                <span>{label}</span>
                            </div>)
                        }
                    </div>
                </div>
            </section>
            {
                pick('research').length > 0 && <section className="research-callout">
                    <div>
                        <span className="eyebrow">RESEARCH & PUBLICATIONS</span>
                        <h2>{pick('research')[0].title}</h2>
                        <p>{pick('research')[0].subtitle}</p>
                    </div>
                    <Link className="btn neutral" to="/research">View research <ArrowRight size={16} />
                    </Link>
                </section>
            }
        </main>
    </>
}

function Projects({ entries }: { entries: Entry[] }) {
    const [query, setQuery] = useState('');
    const [category, setCategory] = useState('All');
    const projects = entries.filter(e => e.kind === 'project');
    const categories = ['All', ...new Set(projects.map(e => e.subtitle).filter(Boolean))];
    const items = projects.filter(e => (category === 'All' || e.subtitle === category) && [e.title, e.description, e.subtitle, ...e.tags].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
    return <main className="page">
        <Heading
            eyebrow="SELECTED WORK"
            title="Projects"
            description="Applications, experiments and engineering work."
        />
        <div className="project-tools">
            <label className="search-label">Search projects<input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search by title or technology"
            />
            </label>
            <div className="filters" aria-label="Project category">
                {
                    categories.map(c => <button
                        type="button"
                        className={category === c ? 'selected' : ''}
                        aria-pressed={category === c}
                        key={c}
                        onClick={() => setCategory(c)}
                    >{c}</button>)
                }
            </div>
        </div>
        <p className="result-count" role="status">
            {items.length} {items.length === 1 ? 'project' : 'projects'}
        </p>
        <div className="project-grid full">{items.map(e => <ProjectCard key={e.id} item={e} />)}</div>
        {!items.length && <p>No matching projects.</p>}
    </main>
}

function Detail({ entries }: { entries: Entry[] }) {
    const { id } = useParams();
    const item = entries.find(e => e.id === id && e.kind === 'project');
    return <main className="page">
        <Link className="text-link" to="/projects">← Back to projects</Link>
        {
            item ? <>
                <Heading eyebrow={item.subtitle || 'PROJECT'} title={item.title} />
                {item.image_path && <img
                    className="detail-image"
                    src={asset(item.image_path)}
                    alt={item.title + ' screenshot'}
                />}
                <p className="detail-description preline">{item.description}</p>
                <Tags tags={item.tags} />
                <div className="card-actions">
                    {ext(item.link, 'View repository', 'btn primary')}
                    {ext(item.secondary_link, 'Live demo', 'btn neutral')}
                    {attachment(item.file_path, 'Project document')}
                </div>
            </> : <p>Project not found or not published.</p>
        }
    </main>
}

function Listing({ entries, kind }: {
    entries: Entry[];
    kind: Kind
}) {
    const items = entries.filter(e => e.kind === kind);
    const groups = [...new Set(items.map(e => e.subtitle || 'Other'))];
    return <main className="page">
        <Heading eyebrow="PORTFOLIO" title={kind === 'research' ? 'Research & Publications' : names[kind]} />
        {
            kind === 'skill' ? <div className="entry-grid skills-grid">
                {
                    groups.map(g => <article className="entry-card" key={g}>
                        <div>
                            <h2>{g}</h2>
                            <div className="skill-list">
                                {
                                    items.filter(e => (e.subtitle || 'Other') === g).map(e => <div key={e.id}>
                                        <TechIcon name={e.title} />
                                        <span>{e.title}</span>
                                    </div>)
                                }
                            </div>
                        </div>
                    </article>)
                }
            </div> : <div className={kind === 'experience' || kind === 'education' ? 'timeline' : 'entry-grid'}>{items.map(e => <EntryCard key={e.id} item={e} />)}</div>
        }
        {!items.length && <p>No entries published yet.</p>}
    </main>
}

function Contact({ profile }: { profile: Entry | undefined }) {
    return <main className="page">
        <Heading
            eyebrow="GET IN TOUCH"
            title="Let’s connect."
            description="Open to AI/ML, generative AI and software engineering opportunities."
        />
        <div className="entry-card">
            <div>
                <h2>Find me online</h2>
                <div className="card-actions">
                    {profile && ext(profile.link, 'GitHub', 'btn neutral')}
                    {profile && ext(profile.secondary_link, 'LinkedIn', 'btn primary')}
                    {profile && attachment(profile.file_path, 'Resume')}
                    {
                        profile?.contact_email && <a className="btn neutral" href={'mailto:' + profile.contact_email}>
                            <Mail size={16} /> Email</a>
                    }
                </div>
            </div>
        </div>
    </main>
}

export default function App() {
    const [entries, setEntries] = useState<Entry[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [dark, setDark] = useState(() => localStorage.getItem('portfolio-theme') === 'dark');
    const [menu, setMenu] = useState(false);
    const location = useLocation();
    const isAdmin = location.pathname.startsWith('/admin');
    const profile = entries.find(e => e.kind === 'profile');
    const navKinds: Record<string, Kind> = {
        '/projects': 'project',
        '/skills': 'skill',
        '/experience': 'experience',
        '/research': 'research',
        '/education': 'education',
        '/certifications': 'certification',
        '/achievements': 'achievement'
    };
    const visibleNavigation = navigation.filter(([, path]) => !supabase || !navKinds[path] || entries.some(e => e.kind === navKinds[path]));
    const reload = async () => {
        setLoading(true);
        setError('');
        try {
            setEntries(await readEntries());
        } catch (e) {
            setError((e as Error).message || 'Could not load portfolio.');
        } finally {
            setLoading(false);
        }
    };
    useEffect(() => {
        void reload();
    }, []);
    useEffect(() => {
        document.documentElement.dataset.theme = dark ? 'dark' : 'light';
        localStorage.setItem('portfolio-theme', dark ? 'dark' : 'light');
    }, [dark]);
    useEffect(() => {
        setMenu(false);
        window.scrollTo(0, 0);
        const page = navigation.find(n => n[1] === location.pathname)?.[0];
        document.title = (page && page !== 'Home' ? page + ' | ' : '') + 'M.S. Fanai | AI/ML Portfolio';
    }, [location.pathname]);
    return <div className="site">
        <a
            className="skip"
            href="#main-content"
            onClick={e => {
                e.preventDefault();
                document.getElementById('main-content')?.focus();
            }}
        >Skip to content</a>
        <aside className="social-rail">
            <span className="status-dot" />
            {
                profile && safeLink(profile.link) && <a
                    aria-label="GitHub"
                    href={safeLink(profile.link)}
                    target="_blank"
                    rel="noreferrer"
                >
                    <Github />
                </a>
            }
            {
                profile && safeLink(profile.secondary_link) && <a
                    aria-label="LinkedIn"
                    href={safeLink(profile.secondary_link)}
                    target="_blank"
                    rel="noreferrer"
                >
                    <Linkedin />
                </a>
            }
            <Link aria-label="Contact" to="/contact">
                <Mail />
            </Link>
            <i />
            <span>MS / 01</span>
        </aside>
        <div className="site-main">
            <header>
                <Link className="brand" to="/">
                    <Code2 size={30} /> M.S. Fanai</Link>
                <nav aria-label="Main navigation" className={menu ? 'open' : ''}>
                    {visibleNavigation.map(([label, path]) => <NavLink
                        key={path}
                        to={path}
                        end={path === '/'}
                    >{label}</NavLink>)}
                </nav>
                <div className="header-actions">
                    <button
                        className="icon-button"
                        onClick={() => setDark(!dark)}
                        aria-label={dark ? 'Light mode' : 'Dark mode'}
                    >{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
                    {
                        profile?.file_path ? <a
                            className="resume"
                            href={asset(profile.file_path)}
                            target="_blank"
                            rel="noopener noreferrer"
                        >Resume <Download size={15} />
                        </a> : !supabase ? <span className="resume resume-pending" title="Upload your resume in Admin after setup">Resume <Download size={15} />
                        </span> : null
                    }
                    <button
                        className="icon-button menu-toggle"
                        aria-label="Toggle navigation"
                        aria-expanded={menu}
                        onClick={() => setMenu(!menu)}
                    >{menu ? <X /> : <Menu />}</button>
                </div>
            </header>
            {
                !supabase && !isAdmin && <div className="preview-banner">Local preview · connect Supabase to enable live content and admin editing.</div>
            }
            <div id="main-content" tabIndex={-1}>
                {
                    isAdmin ? <Routes>
                        <Route path="/admin/*" element={<Admin onSaved={reload} />} />
                    </Routes> : loading ? <div className="page" role="status">Loading portfolio…</div> : error ? <div className="page" role="alert">
                        <h2>Could not load content</h2>
                        <p>{error}</p>
                        <button className="btn neutral" onClick={reload}>Retry</button>
                    </div> : <Routes>
                        <Route path="/" element={<Home entries={entries} profile={profile} />} />
                        <Route path="/projects" element={<Projects entries={entries} />} />
                        <Route path="/projects/:id" element={<Detail entries={entries} />} />
                        {
                            ([
                                ['skills', 'skill'],
                                ['experience', 'experience'],
                                ['research', 'research'],
                                ['education', 'education'],
                                ['certifications', 'certification'],
                                ['achievements', 'achievement']
                            ] as const).map(([path, kind]) => <Route
                                key={path}
                                path={'/' + path}
                                element={<Listing entries={entries} kind={kind} />}
                            />)
                        }
                        <Route path="/contact" element={<Contact profile={profile} />} />
                        <Route
                            path="*"
                            element={<main className="page">
                                <h1>Page not found</h1>
                                <Link to="/">Return home</Link>
                            </main>}
                        />
                    </Routes>
                }
            </div>
            <footer>
                <span>© {new Date().getFullYear()} M.S. Fanai</span>
                <Link to="/admin">Admin access</Link>
            </footer>
        </div>
    </div>
}
