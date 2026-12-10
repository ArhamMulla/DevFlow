import { useState } from 'react'
import { CheckCircle2, LogOut, Save, UserRound } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function SettingsPage({ onLogout }: { onLogout: () => Promise<void> }) {
  const { user, updateDisplayName } = useAuth()
  const [displayName, setDisplayName] = useState(String(user?.user_metadata?.display_name ?? ''))
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setIsSaving(true)
    setError('')
    setSaved(false)
    try {
      await updateDisplayName(displayName.trim())
      setSaved(true)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to update your display name.')
    } finally {
      setIsSaving(false)
    }
  }

  return <div className="mx-auto max-w-3xl space-y-7"><div><p className="text-sm text-slate-500">Workspace / Settings</p><h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">Settings</h2><p className="mt-1 text-sm text-slate-500">Manage your account details and preferences.</p></div><section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><div className="flex items-center gap-3 border-b border-slate-100 pb-5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><UserRound size={19} /></span><div><h3 className="font-semibold text-slate-900">Profile</h3><p className="mt-1 text-sm text-slate-500">Your display name is stored with your Supabase account.</p></div></div><form onSubmit={handleSubmit} className="mt-6 space-y-5"><label className="block text-sm font-medium text-slate-700">Email address<input value={user?.email ?? ''} readOnly className="mt-2 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500" /></label><label className="block text-sm font-medium text-slate-700">Display name<input value={displayName} onChange={event => setDisplayName(event.target.value)} placeholder="Your name" className="mt-2 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm outline-none ring-indigo-500 focus:ring-2" /></label>{error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}{saved && <p role="status" className="flex items-center gap-2 text-sm text-emerald-600"><CheckCircle2 size={16} />Profile updated.</p>}<button disabled={isSaving} className="flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"><Save size={16} />{isSaving ? 'Saving...' : 'Save changes'}</button></form></section><section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><div><h3 className="font-semibold text-slate-900">Account</h3><p className="mt-1 text-sm text-slate-500">Sign out of your DevFlow workspace on this device.</p></div><button onClick={() => void onLogout()} className="mt-5 flex items-center gap-2 rounded-lg border border-rose-200 px-3.5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"><LogOut size={16} />Log out</button></section></div>
}
