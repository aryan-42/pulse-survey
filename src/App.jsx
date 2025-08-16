import React from 'react'
import { Routes, Route, Link, Navigate } from 'react-router-dom'
import Survey from './pages/Survey.jsx'
import Admin from './pages/Admin.jsx'
import { useAuth } from './lib/useAuth.js'

export default function App(){
  const { user, isAdmin } = useAuth()

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <header className="max-w-md mx-auto px-4 pt-4 pb-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-600 flex items-center justify-center shadow-sm text-white font-bold">PS</div>
          <div>
            <h1 className="text-xl font-semibold">Pulse Survey</h1>
            <p className="text-xs text-neutral-500">Mobile-first micro feedback</p>
          </div>
        </div>
        <nav className="mt-3 flex gap-2">
          <Link className="px-3 py-2 rounded-xl border text-sm bg-white" to="/s/current">Survey</Link>
          <Link className="px-3 py-2 rounded-xl border text-sm bg-white" to="/admin">Admin</Link>
        </nav>
      </header>

      <main className="max-w-md mx-auto px-4 pb-24 pt-4">
        <Routes>
          <Route path="/" element={<Navigate to="/s/current" replace />} />
          <Route path="/s/:taskId" element={<Survey />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-neutral-200">
        <div className="max-w-md mx-auto px-4 py-2 text-center text-xs text-neutral-500">
          © {new Date().getFullYear()} Pulse Survey
        </div>
      </footer>
    </div>
  )
}
