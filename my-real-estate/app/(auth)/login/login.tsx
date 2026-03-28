'use client'
import { Eye, EyeOff, LayoutDashboard, Lock as LockIcon, Mail } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "../../lib/supabase";
import styles from "../../styles/auth.module.css";

export default function Login() {
    const router = useRouter(); 
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    })
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData({...formData, [e.target.name]: e.target.value})
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setIsLoading(true)
        const {error} = await supabase.auth.signInWithPassword({
            email: formData.email,
            password: formData.password,
        })
        if (error) {
            setError(error.message)
            return
        }
        router.push('/')
    }
    return (
        <div className={styles.signInPage} >
            <div className={styles.formBox}>
            
                <div className={styles.formText}>
                    <div className={styles.logoIcon}>
                        <LayoutDashboard size={32} color="white"/>
                    </div>
                    <h1 className={styles.loginTitle}>Welcome Back</h1>
                    <p className={styles.subTitle}>Sign in to your account</p>
                </div>
                <div className={styles.inputFormBox}>
                    <form onSubmit={handleSubmit} className={styles.signInFieldBox}>
                        <div className={styles.fieldStyles}>
                            <label htmlFor="email" className={styles.loginLabel}>Email</label>
                            <div className={styles.inputContainer}>
                                <Mail size={20} className={styles.inputIcon}/>
                                <input 
                                    type="email" 
                                    id="email" 
                                    name="email" 
                                    value={formData.email} 
                                    onChange={handleChange} 
                                    className={styles.inputField} 
                                    required 
                                    placeholder="example@example.com"
                                />
                            </div>
                        </div>
                        <div className={styles.fieldStyles}>
                            <label htmlFor="password" className={styles.loginLabel}>Password</label>
                            <div className={styles.inputContainer}>
                                <LockIcon size={20} className={styles.inputIcon}/>
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    id="password"
                                    name="password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    className={styles.inputField}
                                    required
                                    placeholder="********"
                                />
                                <button 
                                    type="button" 
                                    className={styles.hideButton}
                                    onClick={() => setShowPassword(!showPassword)}>

                                    {showPassword ? 
                                        <EyeOff size={20}/> : <Eye size={20}/>}
                                </button>
                            </div>
                        </div>
                        {error && <p className={styles.onError}>{error}</p>}
                        <button type="submit" className={styles.signInButton}>
                            Sign In
                        </button>
                    </form>
                    <p className={styles.sUpLink}>
                        Don't have an account?{' '} <Link href="/signup" className={styles.logLink}>Sign up</Link>
                    </p>
                </div>
            </div>
        </div>
    )
}