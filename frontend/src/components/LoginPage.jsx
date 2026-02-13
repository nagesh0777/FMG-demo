import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Eye, EyeOff, AlertCircle, Loader2, User, Mail, Lock, UserPlus, ArrowLeft } from 'lucide-react';
import { customerService } from '../services/api';

export default function LoginPage({ onLogin }) {
    const [isRegistering, setIsRegistering] = useState(false);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');
        setLoading(true);

        try {
            if (isRegistering) {
                await customerService.register({ username, password, fullName, email });
                setSuccess('Account created successfully! You can now sign in.');
                setIsRegistering(false);
                // Keep the password to make login easier
            } else {
                await onLogin(username, password);
            }
        } catch (err) {
            setError(err?.response?.data?.error || (isRegistering ? 'Registration failed' : 'Invalid credentials'));
        } finally {
            setLoading(false);
        }
    };

    const quickLogin = (user, pass) => {
        setUsername(user);
        setPassword(pass);
        setIsRegistering(false);
    };

    return (
        <div className="min-h-screen flex items-center justify-center relative overflow-hidden"
            style={{
                background: 'linear-gradient(135deg, #fef2f2 0%, #fff1f2 30%, #ffe4e6 60%, #fecdd3 100%)'
            }}>
            {/* Background decorations */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full opacity-20"
                    style={{ background: 'radial-gradient(circle, #C62828 0%, transparent 70%)' }} />
                <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full opacity-15"
                    style={{ background: 'radial-gradient(circle, #E53935 0%, transparent 70%)' }} />
            </div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="w-full max-w-md bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl p-8 relative z-10 border border-white/50"
            >
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-red-600 text-white shadow-xl mb-4 transform -rotate-3 hover:rotate-0 transition-transform duration-300">
                        <Shield size={32} />
                    </div>
                    <h1 className="text-2xl font-bold text-gray-800">FMG Insurance</h1>
                    <p className="text-gray-500 text-sm mt-1">{isRegistering ? 'Join our customer portal' : 'Enterprise TPA Portal'}</p>
                </div>

                <AnimatePresence mode="wait">
                    <motion.div
                        key={isRegistering ? 'register' : 'login'}
                        initial={{ opacity: 0, x: isRegistering ? 10 : -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: isRegistering ? -10 : 10 }}
                        transition={{ duration: 0.2 }}
                    >
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {isRegistering && (
                                <>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-gray-500 uppercase ml-1">Full Name</label>
                                        <div className="relative">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                                <User size={18} />
                                            </div>
                                            <input
                                                type="text"
                                                required
                                                value={fullName}
                                                onChange={(e) => setFullName(e.target.value)}
                                                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                                                placeholder="e.g. John Doe"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-gray-500 uppercase ml-1">Email Address</label>
                                        <div className="relative">
                                            <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                                <Mail size={18} />
                                            </div>
                                            <input
                                                type="email"
                                                required
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                                                placeholder="john@example.com"
                                            />
                                        </div>
                                    </div>
                                </>
                            )}

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase ml-1">Username</label>
                                <div className="relative">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                        <UserPlus size={18} />
                                    </div>
                                    <input
                                        type="text"
                                        required
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        className="w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                                        placeholder="Pick a username"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-bold text-gray-500 uppercase ml-1">Password</label>
                                <div className="relative">
                                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                                        <Lock size={18} />
                                    </div>
                                    <input
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        className="w-full pl-11 pr-12 py-3 bg-gray-50 border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                                        placeholder="••••••••"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            {error && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="flex items-center gap-2 bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm border border-red-100"
                                >
                                    <AlertCircle size={16} />
                                    {error}
                                </motion.div>
                            )}

                            {success && (
                                <motion.div
                                    initial={{ opacity: 0, y: -10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="flex items-center gap-2 bg-green-50 text-green-700 px-4 py-3 rounded-xl text-sm border border-green-100"
                                >
                                    <Shield size={16} />
                                    {success}
                                </motion.div>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 rounded-xl text-white font-semibold text-sm transition-all active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-2"
                                style={{
                                    background: 'linear-gradient(135deg, #C62828 0%, #E53935 100%)',
                                    boxShadow: '0 4px 16px rgba(198, 40, 40, 0.3)'
                                }}
                            >
                                {loading ? <Loader2 size={18} className="animate-spin" /> : null}
                                {loading ? (isRegistering ? 'Creating Account...' : 'Authenticating...') : (isRegistering ? 'Create Account' : 'Sign In')}
                            </button>
                        </form>
                    </motion.div>
                </AnimatePresence>

                <div className="mt-6 text-center">
                    <button
                        onClick={() => setIsRegistering(!isRegistering)}
                        className="text-sm font-medium text-gray-500 hover:text-red-600 transition-colors flex items-center justify-center gap-1 mx-auto"
                    >
                        {isRegistering ? (
                            <><ArrowLeft size={14} /> Back to Sign In</>
                        ) : (
                            <>New customer? <span className="text-red-600">Create an account</span></>
                        )}
                    </button>
                </div>

                {!isRegistering && (
                    <div className="mt-8 pt-6 border-t border-gray-100">
                        <p className="text-xs text-gray-400 text-center mb-3 uppercase tracking-wider font-medium">Quick Access — Demo Accounts</p>
                        <div className="grid grid-cols-1 gap-2">
                            <button
                                onClick={() => quickLogin('fmg_admin', 'admin123')}
                                className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-gray-50 hover:bg-red-50 border border-gray-100 hover:border-red-200 transition-all text-xs group"
                            >
                                <span className="font-semibold text-gray-700 group-hover:text-red-700">FMG Admin</span>
                                <span className="text-gray-400 group-hover:text-red-500">fmg_admin / admin123</span>
                            </button>
                            <button
                                onClick={() => quickLogin('fmg_employee', 'emp123')}
                                className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-gray-50 hover:bg-red-50 border border-gray-100 hover:border-red-200 transition-all text-xs group"
                            >
                                <span className="font-semibold text-gray-700 group-hover:text-red-700">FMG Analyst</span>
                                <span className="text-gray-400 group-hover:text-red-500">fmg_employee / emp123</span>
                            </button>
                            <button
                                onClick={() => quickLogin('icici_user', 'carrier123')}
                                className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-gray-50 hover:bg-blue-50 border border-gray-100 hover:border-blue-200 transition-all text-xs group"
                            >
                                <span className="font-semibold text-gray-700 group-hover:text-blue-700">ICICI Carrier</span>
                                <span className="text-gray-400 group-hover:text-blue-500">icici_user / carrier123</span>
                            </button>
                            <button
                                onClick={() => quickLogin('john_customer', 'cust123')}
                                className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-gray-50 hover:bg-teal-50 border border-gray-100 hover:border-teal-200 transition-all text-xs group"
                            >
                                <span className="font-semibold text-gray-700 group-hover:text-teal-700">Demo Customer</span>
                                <span className="text-gray-400 group-hover:text-teal-500">john_customer / cust123</span>
                            </button>
                        </div>
                    </div>
                )}

                <p className="text-center text-[10px] text-gray-400 mt-6 uppercase tracking-widest font-bold">
                    © 2026 FMG Insurance Services
                </p>
            </motion.div>
        </div>
    );
}
