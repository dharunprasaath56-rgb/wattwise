
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import Logo from '@/components/Logo';
import AnimatedBackground from '../components/AnimatedBackground';

type Mode = 'signin' | 'signup';

export default function LandingPage() {
  const { signIn, signUp } = useAuth();

  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup' && password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setBusy(true);

    try {
      const result =
        mode === 'signin'
          ? await signIn(email, password)
          : await signUp(name, email, password);

      if (result.error) {
        setError(result.error);
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative isolate min-h-screen bg-black overflow-hidden">

      {/* Animated Background Layer */}
      <AnimatedBackground />

      {/* Login Page Content Layer */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 py-10">

        {/* WattWise Logo and Heading */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col items-center mb-8"
        >
          <Logo size={88} />

          <h1 className="mt-5 text-4xl font-bold tracking-tight text-glow">
            Watt<span className="text-pw-blue-500">Wise</span>
          </h1>

          <p className="mt-2 text-sm text-white/60 tracking-wide text-center">
            AI-powered electricity bill analysis & energy insights
          </p>
        </motion.div>

        {/* Authentication Card */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="w-full max-w-md glass-strong rounded-2xl p-8"
        >

          {/* Sign In / Sign Up Tabs */}
          <div className="flex gap-2 p-1 mb-6 rounded-xl glass">

            {(['signin', 'signup'] as Mode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setError(null);
                }}
                className="relative flex-1 py-2.5 text-sm font-semibold rounded-lg transition-colors"
              >
                {mode === m && (
                  <motion.div
                    layoutId="authTab"
                    className="absolute inset-0 rounded-lg"
                    style={{
                      background:
                        'linear-gradient(135deg, #00aaff 0%, #0066ff 100%)',
                      boxShadow: '0 0 20px rgba(0,170,255,0.5)',
                    }}
                    transition={{
                      type: 'spring',
                      stiffness: 300,
                      damping: 26,
                    }}
                  />
                )}

                <span
                  className={`relative z-10 ${
                    mode === m ? 'text-white' : 'text-white/50'
                  }`}
                >
                  {m === 'signin' ? 'Sign In' : 'Create Account'}
                </span>
              </button>
            ))}

          </div>

          {/* Authentication Form */}
          <form onSubmit={handleSubmit} className="space-y-4">

            <AnimatePresence mode="popLayout">
              {mode === 'signup' && (
                <motion.div
                  key="name"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <FieldInput
                    icon={<User size={18} />}
                    placeholder="Full Name"
                    value={name}
                    onChange={setName}
                    type="text"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Email */}
            <FieldInput
              icon={<Mail size={18} />}
              placeholder="Email ID"
              value={email}
              onChange={setEmail}
              type="email"
            />

            {/* Password */}
            <div className="relative">
              <FieldInput
                icon={<Lock size={18} />}
                placeholder="Password"
                value={password}
                onChange={setPassword}
                type={showPwd ? 'text' : 'password'}
              />

              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-pw-blue-400"
              >
                {showPwd ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {/* Confirm Password */}
            <AnimatePresence mode="popLayout">
              {mode === 'signup' && (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <FieldInput
                    icon={<Lock size={18} />}
                    placeholder="Confirm Password"
                    value={confirm}
                    onChange={setConfirm}
                    type="password"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Error Message */}
            {error && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2"
              >
                {error}
              </motion.p>
            )}

            {/* Submit Button */}
            <motion.button
              type="submit"
              disabled={busy}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="btn-glow w-full py-3 text-base disabled:opacity-60"
            >
              {busy ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin-ring" />
                  Please wait...
                </span>
              ) : mode === 'signin' ? (
                'Sign In'
              ) : (
                'Create Account'
              )}
            </motion.button>

          </form>
        </motion.div>

        {/* Security Information */}
        <p className="mt-6 text-xs text-white/40 text-center max-w-sm">
          Your credentials are securely stored with encrypted password hashing.
        </p>

      </div>
    </div>
  );
}

// Reusable Input Component
function FieldInput({
  icon,
  placeholder,
  value,
  onChange,
  type,
}: {
  icon: React.ReactNode;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  type: string;
}) {
  return (
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-pw-blue-400/70">
        {icon}
      </span>

      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className="input-glass w-full pl-10 pr-3 py-3 text-sm"
      />
    </div>
  );
}
