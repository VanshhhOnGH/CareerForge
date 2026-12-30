import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router'
import "../auth.form.scss"
import { useAuth } from '../hooks/useAuth'
import ErrorBanner from '../../../components/ErrorBanner'

const Login = () => {

    const { loading, error, clearError, handleLogin } = useAuth()
    const navigate = useNavigate()

    const [ email, setEmail ] = useState("")
    const [ password, setPassword ] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        const success = await handleLogin({ email, password })
        if (success) {
            navigate('/')
        }
    }

    if (loading) {
        return (
            <main className='loading-screen'>
                <div className='cf-spinner' />
                <h1>Loading...</h1>
            </main>
        )
    }


    return (
        <main className="auth-page">
            <Link to="/" className="cf-brand">
                <span className="cf-brand__mark" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2l2.6 6.8L21.5 11l-6.9 2.2L12 20l-2.6-6.8L2.5 11l6.9-2.2L12 2z" />
                    </svg>
                </span>
                <span>CareerForge</span>
            </Link>

            <div className="form-container">
                <h1>Welcome back</h1>
                <p className="auth-subtitle">Sign in to access your interview plans.</p>
                <ErrorBanner message={error} onDismiss={clearError} />
                <form onSubmit={handleSubmit}>
                    <div className="input-group">
                        <label htmlFor="email">Email</label>
                        <input
                            required
                            value={email}
                            onChange={(e) => { setEmail(e.target.value) }}
                            type="email" id="email" name='email' placeholder='Enter email address' />
                    </div>
                    <div className="input-group">
                        <label htmlFor="password">Password</label>
                        <input
                            required
                            value={password}
                            onChange={(e) => { setPassword(e.target.value) }}
                            type="password" id="password" name='password' placeholder='Enter password' />
                    </div>
                    <button className='button primary-button' >Login</button>
                </form>
                <p className="auth-footer">Don't have an account? <Link to={"/register"} >Register</Link> </p>
            </div>
        </main>
    )
}

export default Login