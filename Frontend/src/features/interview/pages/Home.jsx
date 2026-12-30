import React, { useState, useRef } from 'react'
import "../style/home.scss"
import { useInterview } from '../hooks/useInterview.js'
import { useAuth } from '../../auth/hooks/useAuth.js'
import { Link, useNavigate } from 'react-router'
import ErrorBanner from '../../../components/ErrorBanner.jsx'

const BrandLogo = () => (
    <Link to="/" className="cf-brand">
        <span className="cf-brand__mark" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l2.6 6.8L21.5 11l-6.9 2.2L12 20l-2.6-6.8L2.5 11l6.9-2.2L12 2z" />
            </svg>
        </span>
        <span>CareerForge</span>
    </Link>
)

const Home = () => {

    const { loading, error, clearError, generateReport, reports, deleteReport } = useInterview()
    const { user, handleLogout } = useAuth()
    const [ jobDescription, setJobDescription ] = useState("")
    const [ selfDescription, setSelfDescription ] = useState("")
    const [ selectedFileName, setSelectedFileName ] = useState("")
    const [ localError, setLocalError ] = useState("")
    const [ deletingId, setDeletingId ] = useState(null)
    const resumeInputRef = useRef()
    const reportsRowRef = useRef()

    const navigate = useNavigate()

    const scrollReports = (direction) => {
        if (!reportsRowRef.current) return
        const scrollAmount = Math.max(280, reportsRowRef.current.clientWidth * 0.75)
        reportsRowRef.current.scrollBy({
            left: direction === "left" ? -scrollAmount : scrollAmount,
            behavior: "smooth",
        })
    }

    const handleDeleteReport = async (e, reportId, title) => {
        e.stopPropagation()
        if (deletingId) return

        const confirmed = window.confirm(`Delete "${title || 'Untitled Position'}"? This cannot be undone.`)
        if (!confirmed) return

        setDeletingId(reportId)
        try {
            await deleteReport(reportId)
        } finally {
            setDeletingId(null)
        }
    }

    const onLogout = async () => {
        await handleLogout()
        navigate("/login")
    }

    const handleFileChange = (e) => {
        const file = e.target.files?.[ 0 ]
        setSelectedFileName(file ? file.name : "")
        if (localError) setLocalError("")
    }

    const handleGenerateReport = async () => {
        const resumeFile = resumeInputRef.current?.files?.[ 0 ]

        // Basic client-side checks so users get instant feedback before calling the API
        if (!jobDescription.trim()) {
            setLocalError("Please enter a target job description.")
            return
        }
        if (!resumeFile && !selfDescription.trim()) {
            setLocalError("Please upload a resume PDF or enter your self-description.")
            return
        }
        if (resumeFile && resumeFile.size > 3 * 1024 * 1024) {
            setLocalError("Resume file is too large. Maximum allowed size is 3MB.")
            return
        }

        setLocalError("")
        const data = await generateReport({ jobDescription, selfDescription, resumeFile })
        if (data?._id) {
            navigate(`/interview/${data._id}`)
        }
    }

    if (loading) {
        return (
            <main className='loading-screen'>
                <div className='cf-spinner' />
                <h1>Loading your interview plan...</h1>
                <p>Analyzing your profile and preparing tailored questions.</p>
            </main>
        )
    }

    return (
        <div className='home-page'>
            {/* Ambient Violet Spotlight Lighting */}
            <div className='hero-lighting' aria-hidden="true" />

            {/* Top Navigation Bar */}
            <header className='top-nav'>
                <BrandLogo />

                <nav className='top-nav__links' aria-label="Main navigation">
                    <a href='#create-plan'>Create Plan</a>
                    {reports.length > 0 && <a href='#recent-plans'>Recent Plans</a>}
                   
                </nav>

                <div className='top-nav__actions'>
                    <button
                        type='button'
                        onClick={onLogout}
                        className='button ghost-button top-nav__logout'
                    >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                            <polyline points="16 17 21 12 16 7" />
                            <line x1="21" y1="12" x2="9" y2="12" />
                        </svg>
                        Logout
                    </button>
                </div>
            </header>

            {/* Hero Section */}
            <section className='hero-section'>
                <h1 className='hero-section__title'>
                    Create your custom <span className='highlight'>interview plan</span>
                </h1>
                <p className='hero-section__subtitle'>
                    Let our AI analyze your target job description and unique profile to craft a winning strategy and single-page tailored resume.
                </p>
                <a href='#create-plan' className='button primary-button hero-section__cta'>
                    Get started
                </a>
            </section>

            {/* Glowing Curved Horizon + Framed Workspace Card */}
            <section id='create-plan' className='frame-stage'>
                <div className='horizon-glow' aria-hidden="true" />

                {/* Error Alert Banner */}
                {(localError || error) && (
                    <div className='error-wrap'>
                        <ErrorBanner
                            message={localError || error}
                            onDismiss={() => {
                                setLocalError("")
                                clearError()
                            }}
                        />
                    </div>
                )}

                {/* Main Card */}
                <div className='interview-card'>
                    <div className='interview-card__topbar'>
                        <span className='interview-card__greeting'>
                            {user?.username ? `Welcome back, ${user.username}!` : "Build your personalized prep workspace"}
                        </span>
                        <div className='interview-card__dots' aria-hidden="true">
                            <span />
                            <span />
                            <span />
                        </div>
                    </div>

                    <div className='interview-card__body'>

                        {/* Left Panel - Job Description */}
                        <div className='panel panel--left'>
                            <div className='panel__header'>
                                <span className='panel__icon'>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>
                                </span>
                                <h2>Target Job Description</h2>
                                <span className='badge badge--required'>Required</span>
                            </div>
                            <textarea
                                value={jobDescription}
                                onChange={(e) => { setJobDescription(e.target.value) }}
                                className='panel__textarea'
                                placeholder={`Paste the full job description here...\ne.g. 'Senior Frontend Engineer at Google requires proficiency in React, TypeScript, and large-scale system design...'`}
                                maxLength={5000}
                            />
                            <div className='char-counter'>{jobDescription.length} / 5000 chars</div>
                        </div>

                        {/* Vertical Divider */}
                        <div className='panel-divider' />

                        {/* Right Panel - Profile */}
                        <div className='panel panel--right'>
                            <div className='panel__header'>
                                <span className='panel__icon'>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                                </span>
                                <h2>Your Profile</h2>
                            </div>

                            {/* Upload Resume */}
                            <div className='upload-section'>
                                <label className='section-label'>
                                    Upload Resume
                                    <span className='badge badge--best'>Best Results</span>
                                </label>
                                <label className='dropzone' htmlFor='resume'>
                                    <span className='dropzone__icon'>
                                        <svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" /></svg>
                                    </span>
                                    <p className='dropzone__title'>{selectedFileName || "Click to upload or drag & drop"}</p>
                                    <p className='dropzone__subtitle'>PDF (Max 3MB)</p>
                                    <input ref={resumeInputRef} onChange={handleFileChange} hidden type='file' id='resume' name='resume' accept='.pdf' />
                                </label>
                            </div>

                            {/* OR Divider */}
                            <div className='or-divider'><span>OR</span></div>

                            {/* Quick Self-Description */}
                            <div className='self-description'>
                                <label className='section-label' htmlFor='selfDescription'>Quick Self-Description</label>
                                <textarea
                                    value={selfDescription}
                                    onChange={(e) => { setSelfDescription(e.target.value) }}
                                    id='selfDescription'
                                    name='selfDescription'
                                    className='panel__textarea panel__textarea--short'
                                    placeholder="Briefly describe your experience, key skills, and years of experience if you don't have a resume handy..."
                                />
                            </div>

                            {/* Info Box */}
                            <div className='info-box'>
                                <span className='info-box__icon'>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" stroke="#0d0a16" strokeWidth="2" /><line x1="12" y1="16" x2="12.01" y2="16" stroke="#0d0a16" strokeWidth="2" /></svg>
                                </span>
                                <p>Either a <strong>Resume</strong> or a <strong>Self Description</strong> is required to generate a personalized plan.</p>
                            </div>
                        </div>
                    </div>

                    {/* Card Footer */}
                    <div className='interview-card__footer'>
                        <span className='footer-info'>AI-Powered Strategy Generation &bull; Tailored 1-Page PDF Resume</span>
                        <button
                            onClick={handleGenerateReport}
                            className='generate-btn'>
                            <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" /></svg>
                            Generate My Interview Strategy
                        </button>
                    </div>
                </div>
            </section>

            {/* Recent Reports List (horizontal scrollable carousel with delete buttons) */}
            {reports.length > 0 && (
                <section id='recent-plans' className='recent-reports'>
                    <span className='recent-reports__pill'>Your workspace</span>
                    <h2 className='recent-reports__heading'>My Recent Interview Plans</h2>

                    <div className='reports-carousel'>
                        <ul ref={reportsRowRef} className='reports-list'>
                            {reports.map(report => {
                                const scoreClass = report.matchScore >= 80 ? 'score--high' : report.matchScore >= 60 ? 'score--mid' : 'score--low'
                                const isDeleting = deletingId === report._id
                                return (
                                    <li key={report._id} className='report-item' onClick={() => navigate(`/interview/${report._id}`)}>
                                        <div className='report-item__top'>
                                            <span className={`report-item__score ${scoreClass}`}>{report.matchScore}%</span>
                                            <button
                                                type='button'
                                                className='report-item__delete'
                                                disabled={isDeleting}
                                                onClick={(e) => handleDeleteReport(e, report._id, report.title)}
                                                aria-label={`Delete ${report.title || 'interview report'}`}
                                                title='Delete report'
                                            >
                                                <svg width='15' height='15' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                                                    <polyline points='3 6 5 6 21 6' />
                                                    <path d='M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' />
                                                    <path d='M10 11v6' />
                                                    <path d='M14 11v6' />
                                                    <path d='M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' />
                                                </svg>
                                            </button>
                                        </div>
                                        <div>
                                            <h3>{report.title || 'Untitled Position'}</h3>
                                            <p className='report-meta'>Generated on {new Date(report.createdAt).toLocaleDateString()}</p>
                                        </div>
                                    </li>
                                )
                            })}
                        </ul>

                        {reports.length > 3 && (
                            <div className='reports-controls'>
                                <button
                                    type='button'
                                    className='reports-controls__btn'
                                    onClick={() => scrollReports('left')}
                                    aria-label='Scroll left'
                                >
                                    <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                                        <line x1='19' y1='12' x2='5' y2='12' />
                                        <polyline points='12 19 5 12 12 5' />
                                    </svg>
                                </button>
                                <span className='reports-controls__count'>{reports.length} saved plans</span>
                                <button
                                    type='button'
                                    className='reports-controls__btn'
                                    onClick={() => scrollReports('right')}
                                    aria-label='Scroll right'
                                >
                                    <svg width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='2' strokeLinecap='round' strokeLinejoin='round'>
                                        <line x1='5' y1='12' x2='19' y2='12' />
                                        <polyline points='12 5 19 12 12 19' />
                                    </svg>
                                </button>
                            </div>
                        )}
                    </div>
                </section>
            )}

            {/* Glowing Violet Footer */}
            <footer className='site-footer'>
                <div className='site-footer__inner'>
                    <div className='site-footer__brand'>
                        <BrandLogo />
                        <p>
                            Streamline your interview preparation with AI-tailored questions, roadmaps, and crisp single-page resumes.
                        </p>
                    </div>

                    <div className='site-footer__columns'>
                        <div className='site-footer__col'>
                            <a href='#create-plan'>Create Plan</a>
                            {reports.length > 0 && <a href='#recent-plans'>Recent Plans</a>}
                            
                        </div>
                        <div className='site-footer__col'>
                            <Link to='/privacy-policy'>Privacy Policy</Link>
                            <Link to='/terms-of-service'>Terms of Service</Link>
                            <Link to='/help-center'>Help Center</Link>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    )
}

export default Home
