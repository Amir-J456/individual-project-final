'use client'
import { supabase } from '@/app/lib/supabase'
import { Eye, EyeOff, LayoutDashboard, User } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { FcGoogle } from 'react-icons/fc'
import styles from '../../styles/auth.module.css'

export function Signup() {
    const [signupdata, setsignupdata] = useState({
        firstname: '',
        lastname: '',
        email: '',
        password: '',
        confirmPassword: '',
    })
    const [error, setError] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)
    const router = useRouter()

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setsignupdata({ ...signupdata, [e.target.name]: e.target.value })
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (signupdata.password !== signupdata.confirmPassword) {
            setError('Passwords do not match')
            return
        }

        const { data: userData, error: authError } = await supabase.auth.signUp(
            {
                email: signupdata.email,
                password: signupdata.password,
            }
        )
        if (authError) {
            setError(authError.message)
            return
        }
        if (userData.user) {
            await supabase.auth.updateUser({
                data: {
                    first_name: signupdata.firstname,
                    last_name: signupdata.lastname,
                },
            })
        }
        router.push('/onboarding')
    }
    const GoogleAuth = async () => {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: `${window.location.origin}/auth/callback`,
                skipBrowserRedirect: false,
            },
        })
        if (error) console.error(error)
    }
    return (
        <div className={styles.signInPage}>
            <div className={styles.loginArea}>
                <div className={styles.loginText}>
                    <div className={styles.logoIcon}>
                        <LayoutDashboard size={32} color="white" />
                    </div>
                    <h1 className={styles.loginTitle}>Create an Account</h1>
                    <p className={styles.subTitle}>
                        Start your managing your property with us!
                    </p>
                </div>
                <div
                    className={styles.inputFormBox}
                    style={{ marginBottom: 8 }}
                >
                    <form
                        onSubmit={handleSubmit}
                        className={styles.signInFieldBox}
                    >
                        <div className={styles.fieldStyles}>
                            <label
                                htmlFor="firstname"
                                className={styles.loginLabel}
                            >
                                First Name
                            </label>
                            <div className={styles.inputContainer}>
                                <User size={22} className={styles.inputIcon} />
                                <input
                                    type="text"
                                    id="firstname"
                                    name="firstname"
                                    value={signupdata.firstname}
                                    onChange={handleChange}
                                    required
                                    className={styles.inputField}
                                    placeholder="e.g. Jack"
                                />
                            </div>
                        </div>
                        <div className={styles.fieldStyles}>
                            <label
                                htmlFor="lastname"
                                className={styles.loginLabel}
                            >
                                Last Name
                            </label>
                            <div className={styles.inputContainer}>
                                <User size={22} className={styles.inputIcon} />
                                <input
                                    type="text"
                                    id="lastname"
                                    name="lastname"
                                    value={signupdata.lastname}
                                    onChange={handleChange}
                                    required
                                    className={styles.inputField}
                                    placeholder="e.g. Daniels"
                                />
                            </div>
                        </div>
                        <div className={styles.fieldStyles}>
                            <label
                                htmlFor="email"
                                className={styles.loginLabel}
                            >
                                Email
                            </label>
                            <div className={styles.inputContainer}>
                                <User size={22} className={styles.inputIcon} />
                                <input
                                    type="email"
                                    id="email"
                                    name="email"
                                    value={signupdata.email}
                                    onChange={handleChange}
                                    required
                                    className={styles.inputField}
                                    placeholder="whatever@example.com"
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
                                <User size={22} className={styles.inputIcon} />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    id="password"
                                    name="password"
                                    value={signupdata.password}
                                    onChange={handleChange}
                                    required
                                    className={styles.inputField}
                                    placeholder="********"
                                    minLength={10}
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
                        <div className={styles.fieldStyles}>
                            <label
                                htmlFor="confirmPassword"
                                className={styles.loginLabel}
                            >
                                Confirm Password
                            </label>
                            <div className={styles.inputContainer}>
                                <User size={22} className={styles.inputIcon} />
                                <input
                                    type={
                                        showConfirmPassword
                                            ? 'text'
                                            : 'password'
                                    }
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    value={signupdata.confirmPassword}
                                    onChange={handleChange}
                                    required
                                    className={styles.inputField}
                                    placeholder="********"
                                    minLength={10}
                                />
                                <button
                                    type="button"
                                    className={styles.hideButton}
                                    onClick={() =>
                                        setShowConfirmPassword(
                                            !showConfirmPassword
                                        )
                                    }
                                >
                                    {showConfirmPassword ? (
                                        <EyeOff size={20} />
                                    ) : (
                                        <Eye size={20} />
                                    )}
                                </button>
                            </div>
                        </div>
                        {error && <p className={styles.onError}>{error}</p>}
                        <button type="submit" className={styles.signInButton}>
                            Create Account
                        </button>
                    </form>
                    <div className={styles.authDiv}>
                        <button
                            onClick={GoogleAuth}
                            className={styles.googleSignInButton}
                        >
                            {' '}
                            Sign in with Google
                            <FcGoogle size={16} />
                        </button>
                    </div>
                    <p className={styles.sUpLink}>
                        Already have an account?{' '}
                        <Link href="/login" className={styles.logLink}>
                            {' '}
                            Sign In
                        </Link>
                    </p>
                </div>
            </div>
        </div>
    )
}
