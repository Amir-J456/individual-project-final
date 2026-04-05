'use client'
import {
    Eye,
    EyeOff,
    LayoutDashboard,
    Lock as LockIcon,
    Mail,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { FcGoogle } from 'react-icons/fc'
import { supabase } from '../../lib/supabase'
import styles from '../../styles/auth.module.css'

export default function Login() {
    const router = useRouter()
    const [error, setError] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [showPassword, setShowPassword] = useState(false)
    const [logindata, setlogindata] = useState({
        email: '',
        password: '',
    })
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setlogindata({ ...logindata, [e.target.name]: e.target.value })
        if (error) {
            setError('')
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!logindata.email.includes('@')) {
            setError('Enter a valid email')
            return
        }
        setIsLoading(true)
        const { error: signInError } = await supabase.auth.signInWithPassword({
            email: logindata.email,
            password: logindata.password,
        })
        setIsLoading(false)
        if (signInError) {
            setError(signInError.message)
            return
        }
        window.location.href = '/'
        console.log('signInError', signInError)
    }

    const GoogleAuth = async () => {
        await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: `${window.location.origin}/`,
            },
        })
    }
    return (
        <div className={styles.signInPage}>
            <div className={styles.loginArea}>
                <div className={styles.loginText}>
                    <div className={styles.logoIcon}>
                        <LayoutDashboard size={32} color="white" />
                    </div>
                    <h1 className={styles.loginTitle}>Welcome Back</h1>
                    <p className={styles.subTitle}>Sign in to your account</p>
                </div>
                <div className={styles.inputFormBox}>
                    <form
                        onSubmit={handleSubmit}
                        className={styles.signInFieldBox}
                    >
                        <div className={styles.fieldStyles}>
                            <label
                                htmlFor="email"
                                className={styles.loginLabel}
                            >
                                Email
                            </label>
                            <div className={styles.inputContainer}>
                                <Mail size={20} className={styles.inputIcon} />
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    value={logindata.email}
                                    onChange={handleChange}
                                    className={styles.inputField}
                                    required
                                    placeholder="example@example.com"
                                />
                            </div>
                        </div>
                        <div className={styles.fieldStyles}>
                            <label
                                htmlFor="password"
                                className={styles.loginLabel}
                            >
                                Password
                            </label>
                            <div className={styles.inputContainer}>
                                <LockIcon
                                    size={20}
                                    className={styles.inputIcon}
                                />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    id="password"
                                    name="password"
                                    value={logindata.password}
                                    onChange={handleChange}
                                    className={styles.inputField}
                                    required
                                    placeholder="********"
                                />
                                <button
                                    type="button"
                                    className={styles.hideButton}
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                >
                                    {showPassword ? (
                                        <EyeOff size={20} />
                                    ) : (
                                        <Eye size={20} />
                                    )}
                                </button>
                            </div>
                        </div>
                        {error && <p className={styles.onError}>{error}</p>}
                        <button
                            type="submit"
                            disabled={isLoading}
                            className={`${styles.signInButton} ${isLoading || error ? styles.mutedButton : ''}`}
                        >
                            {isLoading ? (
                                <span className={styles.loadingSpinAnim} />
                            ) : (
                                'Sign In'
                            )}
                        </button>
                    </form>
                    <div className={styles.authDiv}>
                        <button
                            onClick={GoogleAuth}
                            className={styles.googleSignInButton}
                            disabled={isLoading}
                        >
                            Sign in with Google
                            <FcGoogle size={16} />
                        </button>
                    </div>
                    <p className={styles.sUpLink}>
                        Don't have an account?{' '}
                        <Link href="/signup" className={styles.logLink}>
                            Sign up
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    )
}
