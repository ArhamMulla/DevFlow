import { useState } from 'react'
import { ArrowRight, CheckCircle2 } from 'lucide-react'

type LoginPageProps = {
  onLogin: (email: string, password: string) => Promise<void>
  onSignup: (email: string, password: string) => Promise<boolean>
}

export function LoginPage({ onLogin, onSignup }: LoginPageProps) {
  const [isSignup, setIsSignup] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  const toggleMode = () => {
    setIsSignup(value => !value)
    setFormError('')
    setNotice('')
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError('')
    setNotice('')
    setIsSubmitting(true)

    try {
      if (isSignup) {
        const hasSession = await onSignup(email, password)
        if (!hasSession) setNotice('Account created. Check your email to confirm your address, then sign in.')
      } else {
        await onLogin(email, password)
      }
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to complete that request. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return <div className="flex min-h-screen bg-white"><div className="hidden w-1/2 flex-col justify-between bg-indigo-600 p-12 text-white lg:flex"><div className="flex items-center gap-2.5"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-sm font-bold text-indigo-600">D</span><span className="text-lg font-bold">dev<span className="text-indigo-200">flow</span></span></div><div><p className="max-w-md text-4xl font-semibold leading-tight">Make progress visible. Keep your team in flow.</p><p className="mt-5 max-w-sm text-sm leading-6 text-indigo-100">A calm, focused workspace for developers to plan projects, manage tasks, and ship great work.</p></div><p className="text-xs text-indigo-200">© 2024 DevFlow. Built for better work.</p></div><div className="flex flex-1 items-center justify-center p-6"><div className="w-full max-w-sm"><div className="mb-8 lg:hidden"><span className="text-lg font-bold text-slate-950">dev<span className="text-indigo-600">flow</span></span></div><h1 className="text-2xl font-semibold text-slate-950">{isSignup ? 'Create your account' : 'Welcome back'}</h1><p className="mt-2 text-sm text-slate-500">{isSignup ? 'Start organizing your work with DevFlow.' : 'Sign in to continue to your workspace.'}</p>{formError && <p role="alert" className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{formError}</p>}{notice && <p role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">{notice}</p>}<form onSubmit={handleSubmit} className="mt-8 space-y-4"><label className="block text-sm font-medium text-slate-700">Email address<input value={email} onChange={event => setEmail(event.target.value)} type="email" autoComplete="email" required placeholder="you@example.com" className="mt-2 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none ring-indigo-500 focus:ring-2" /></label><label className="block text-sm font-medium text-slate-700">Password<input value={password} onChange={event => setPassword(event.target.value)} type="password" autoComplete={isSignup ? 'new-password' : 'current-password'} minLength={6} required placeholder="••••••••" className="mt-2 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none ring-indigo-500 focus:ring-2" /></label><div className="flex items-center gap-2 text-xs text-slate-500"><CheckCircle2 size={14} className="text-indigo-600" />Secure email authentication powered by Supabase.</div><button disabled={isSubmitting} className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? 'Please wait...' : isSignup ? 'Create account' : 'Sign in'} {!isSubmitting && <ArrowRight size={16} />}</button></form><p className="mt-7 text-center text-sm text-slate-500">{isSignup ? 'Already have an account?' : 'New to DevFlow?'} <button type="button" onClick={toggleMode} className="font-medium text-indigo-600 hover:text-indigo-700">{isSignup ? 'Sign in' : 'Create an account'}</button></p></div></div></div>
}
