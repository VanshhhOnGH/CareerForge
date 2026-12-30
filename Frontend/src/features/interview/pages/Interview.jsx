import React, { useState } from 'react'
import '../style/interview.scss'
import { useInterview } from '../hooks/useInterview.js'
import { useAuth } from '../../auth/hooks/useAuth.js'
import { Link, useNavigate, useParams } from 'react-router'
import ErrorBanner from '../../../components/ErrorBanner.jsx'

const BrandLogo = () => (
    <Link to='/' className='cf-brand'>
        <span className='cf-brand__mark' aria-hidden='true'>
            <svg width='16' height='16' viewBox='0 0 24 24' fill='currentColor'>
                <path d='M12 2l2.6 6.8L21.5 11l-6.9 2.2L12 20l-2.6-6.8L2.5 11l6.9-2.2L12 2z' />
            </svg>
        </span>
        <span>CareerForge</span>
    </Link>
)

const NAV_ITEMS = [
    {
        id: 'technical',
        label: 'Technical Questions',
        shortLabel: 'Technical',
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
            </svg>
        ),
    },
    {
        id: 'behavioral',
        label: 'Behavioral Questions',
        shortLabel: 'Behavioral',
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
        ),
    },
    {
        id: 'roadmap',
        label: 'Road Map',
        shortLabel: 'Road Map',
        icon: (
            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="3 11 22 2 13 21 11 13 3 11" />
            </svg>
        ),
    },
]

// ── Sub-components ────────────────────────────────────────────────────────────
const QuestionCard = ({ item, index }) => {
    const [ open, setOpen ] = useState(index === 0)
    return (
        <div className={`q-card ${open ? 'q-card--open' : ''}`}>
            <div className='q-card__header' onClick={() => setOpen(o => !o)}>
                <span className='q-card__index'>Q{index + 1}</span>
                <p className='q-card__question'>{item.question}</p>
                <span className={`q-card__chevron ${open ? 'q-card__chevron--open' : ''}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                </span>
            </div>
            {open && (
                <div className='q-card__body'>
                    <div className='q-card__section'>
                        <span className='q-card__tag q-card__tag--intention'>Intention</span>
                        <p>{item.intention}</p>
                    </div>
                    <div className='q-card__section'>
                        <span className='q-card__tag q-card__tag--answer'>Model Answer</span>
                        <p>{item.answer}</p>
                    </div>
                </div>
            )}
        </div>
    )
}

const RoadMapDay = ({ day }) => (
    <div className='roadmap-day'>
        <div className='roadmap-day__card'>
            <div className='roadmap-day__header'>
                <span className='roadmap-day__badge'>Day {day.day}</span>
                <h3 className='roadmap-day__focus'>{day.focus}</h3>
            </div>
            <ul className='roadmap-day__tasks'>
                {day.tasks.map((task, i) => (
                    <li key={i}>
                        <span className='roadmap-day__bullet' />
                        {task}
                    </li>
                ))}
            </ul>
        </div>
    </div>
)

// ── Main Component ────────────────────────────────────────────────────────────
const Interview = () => {
    const [ activeNav, setActiveNav ] = useState('technical')
    const { report, loading, pdfLoading, error, clearError, getResumePdf } = useInterview()
    const { handleLogout } = useAuth()
    const { interviewId } = useParams()
    const navigate = useNavigate()

    const onLogout = async () => {
        await handleLogout()
        navigate('/login')
    }

    if (loading) {
        return (
            <main className='loading-screen'>
                <div className='cf-spinner' />
                <h1>Loading your interview plan...</h1>
                <p>Fetching your tailored questions, roadmap, and match insights.</p>
            </main>
        )
    }

    if (!report) {
        return (
            <main className='error-boundary'>
                <div className='error-boundary__card'>
                    <h1 className='error-boundary__title'>Unable to load interview plan</h1>
                    <ErrorBanner message={error || "Interview report not found."} onDismiss={clearError} />
                    <div className='error-boundary__actions'>
                        <Link to='/' className='button primary-button'>
                            Back to Home
                        </Link>
                    </div>
                </div>
            </main>
        )
    }

    const scoreColor =
        report.matchScore >= 80 ? 'score--high' :
            report.matchScore >= 60 ? 'score--mid' : 'score--low'

    const scoreLabel =
        report.matchScore >= 80 ? 'Strong match for this role' :
            report.matchScore >= 60 ? 'Good match — polish a few gaps' : 'Focused prep recommended'

    const activeCount =
        activeNav === 'technical'
            ? `${report.technicalQuestions.length} questions`
            : activeNav === 'behavioral'
                ? `${report.behavioralQuestions.length} questions`
                : `${report.preparationPlan.length}-day plan`

    return (
        <div className='result-page'>
            {/* Ambient Violet Spotlight Lighting */}
            <div className='result-lighting' aria-hidden='true' />

            {/* Top Navigation Bar */}
            <header className='result-nav'>
                <BrandLogo />

                <nav className='result-nav__links' aria-label='Report sections'>
                    {NAV_ITEMS.map(item => (
                        <button
                            key={item.id}
                            type='button'
                            className={`result-nav__link ${activeNav === item.id ? 'result-nav__link--active' : ''}`}
                            onClick={() => setActiveNav(item.id)}
                        >
                            {item.shortLabel}
                        </button>
                    ))}
                </nav>

                <div className='result-nav__actions'>
                    <Link to='/' className='button ghost-button result-nav__btn'>
                        New Plan
                    </Link>
                    <button
                        type='button'
                        onClick={onLogout}
                        className='button ghost-button result-nav__btn'
                    >
                        <svg width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                            <path d='M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4' />
                            <polyline points='16 17 21 12 16 7' />
                            <line x1='21' y1='12' x2='9' y2='12' />
                        </svg>
                        Logout
                    </button>
                </div>
            </header>

            {/* Result Hero */}
            <section className='result-hero'>
                <span className='result-hero__pill'>Interview Strategy Ready</span>
                <h1 className='result-hero__title'>
                    <span className='highlight'>{report.title || 'Interview Report'}</span>
                </h1>
                <p className='result-hero__subtitle'>
                    Your personalized technical &amp; behavioral questions, skill-gap breakdown, and day-by-day preparation roadmap.
                </p>
                <div className='result-hero__actions'>
                    <button
                        disabled={pdfLoading}
                        onClick={() => { getResumePdf(interviewId) }}
                        className='button primary-button result-hero__cta'
                    >
                        <svg height='15' xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor'>
                            <path d='M10.6144 17.7956 11.492 15.7854C12.2731 13.9966 13.6789 12.5726 15.4325 11.7942L17.8482 10.7219C18.6162 10.381 18.6162 9.26368 17.8482 8.92277L15.5079 7.88394C13.7092 7.08552 12.2782 5.60881 11.5105 3.75894L10.6215 1.61673C10.2916.821765 9.19319.821767 8.8633 1.61673L7.97427 3.75892C7.20657 5.60881 5.77553 7.08552 3.97685 7.88394L1.63658 8.92277C.868537 9.26368.868536 10.381 1.63658 10.7219L4.0523 11.7942C5.80589 12.5726 7.21171 13.9966 7.99275 15.7854L8.8704 17.7956C9.20776 18.5682 10.277 18.5682 10.6144 17.7956Z' />
                        </svg>
                        {pdfLoading ? 'Generating PDF...' : 'Download Resume'}
                    </button>
                    <Link to='/' className='button ghost-button result-hero__cta'>
                        Back to Dashboard
                    </Link>
                </div>
            </section>

            {/* 4 Stat Cards Row (matches reference screenshot 3) */}
            <section className='result-stats' aria-label='Report summary'>
                <div className='stat-card stat-card--accent'>
                    <span className={`stat-card__value ${scoreColor}`}>{report.matchScore}%</span>
                    <span className='stat-card__label'>Match Score</span>
                    <span className='stat-card__desc'>{scoreLabel}</span>
                </div>
                <div className='stat-card'>
                    <span className='stat-card__value'>{report.technicalQuestions.length}</span>
                    <span className='stat-card__label'>Technical Qs</span>
                    <span className='stat-card__desc'>Role-specific questions with model answers</span>
                </div>
                <div className='stat-card'>
                    <span className='stat-card__value'>{report.behavioralQuestions.length}</span>
                    <span className='stat-card__label'>Behavioral Qs</span>
                    <span className='stat-card__desc'>Structured prompts and interviewer intent</span>
                </div>
                <div className='stat-card'>
                    <span className='stat-card__value'>{report.preparationPlan.length} Days</span>
                    <span className='stat-card__label'>Prep Road Map</span>
                    <span className='stat-card__desc'>{report.skillGaps.length} key skill gaps prioritized</span>
                </div>
            </section>

            {/* Glowing Curved Horizon + Main Framed Report */}
            <section className='result-stage'>
                <div className='result-horizon' aria-hidden='true' />

                {error && (
                    <div className='result-error-wrap'>
                        <ErrorBanner message={error} onDismiss={clearError} />
                    </div>
                )}

                <div className='result-frame'>
                    {/* Frame Top Tab Bar */}
                    <div className='result-frame__topbar'>
                        <div className='result-frame__tabs'>
                            {NAV_ITEMS.map(item => (
                                <button
                                    key={item.id}
                                    type='button'
                                    className={`result-frame__tab ${activeNav === item.id ? 'result-frame__tab--active' : ''}`}
                                    onClick={() => setActiveNav(item.id)}
                                >
                                    {item.icon}
                                    <span>{item.label}</span>
                                </button>
                            ))}
                        </div>
                        <span className='result-frame__count'>{activeCount}</span>
                    </div>

                    {/* Frame Body */}
                    <div className='result-frame__body'>
                        <main className='result-content'>
                            {activeNav === 'technical' && (
                                <section>
                                    <div className='result-section-head'>
                                        <div>
                                            <h2>Technical Questions</h2>
                                            <p>Click any question to reveal interviewer intention and model answer.</p>
                                        </div>
                                    </div>
                                    <div className='q-list'>
                                        {report.technicalQuestions.map((q, i) => (
                                            <QuestionCard key={i} item={q} index={i} />
                                        ))}
                                    </div>
                                </section>
                            )}

                            {activeNav === 'behavioral' && (
                                <section>
                                    <div className='result-section-head'>
                                        <div>
                                            <h2>Behavioral Questions</h2>
                                            <p>Practice clear STAR-style stories tailored to this role.</p>
                                        </div>
                                    </div>
                                    <div className='q-list'>
                                        {report.behavioralQuestions.map((q, i) => (
                                            <QuestionCard key={i} item={q} index={i} />
                                        ))}
                                    </div>
                                </section>
                            )}

                            {activeNav === 'roadmap' && (
                                <section>
                                    <div className='result-section-head'>
                                        <div>
                                            <h2>Preparation Road Map</h2>
                                            <p>Follow this day-by-day plan to close gaps before interview day.</p>
                                        </div>
                                    </div>
                                    <div className='roadmap-list'>
                                        {report.preparationPlan.map((day) => (
                                            <RoadMapDay key={day.day} day={day} />
                                        ))}
                                    </div>
                                </section>
                            )}
                        </main>

                        <aside className='result-sidebar'>
                            <div className='match-box'>
                                <p className='match-box__label'>Match Score</p>
                                <div className={`match-box__ring ${scoreColor}`}>
                                    <span className='match-box__value'>{report.matchScore}</span>
                                    <span className='match-box__pct'>%</span>
                                </div>
                                <p className='match-box__sub'>{scoreLabel}</p>
                            </div>

                            <div className='skill-gaps'>
                                <p className='skill-gaps__label'>Skill Gaps</p>
                                <div className='skill-gaps__list'>
                                    {report.skillGaps.map((gap, i) => (
                                        <span key={i} className={`skill-tag skill-tag--${gap.severity}`}>
                                            <span>{gap.skill}</span>
                                            <span className='skill-tag__severity'>{gap.severity}</span>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </aside>
                    </div>
                </div>
            </section>

            {/* Glowing Violet Footer (matches reference screenshot 5) */}
            <footer className='result-footer'>
                <div className='result-footer__inner'>
                    <div className='result-footer__brand'>
                        <BrandLogo />
                        <p>
                            Streamline your interview preparation with AI-tailored questions, roadmaps, and crisp single-page resumes.
                        </p>
                    </div>

                    <div className='result-footer__columns'>
                        <div className='result-footer__col'>
                            <Link to='/'>Create New Plan</Link>
                            <Link to='/help-center'>Help Center</Link>
                        </div>
                        <div className='result-footer__col'>
                            <Link to='/privacy-policy'>Privacy Policy</Link>
                            <Link to='/terms-of-service'>Terms of Service</Link>
                            <button type='button' onClick={onLogout}>Logout</button>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    )
}

export default Interview
