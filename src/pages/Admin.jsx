import React, { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../lib/useAuth.js'
import { googleSignIn, emailLinkSignInStart, completeEmailLinkSignInIfPresent, signOutUser } from '../lib/firebase.js'
import { createTask, closeTask, getCurrentTask, getParticipants, getResponses, upsertParticipants, rowsToCSV, csvToRows } from '../lib/db.js'

function Card({children}){
  return <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-4">{children}</div>
}
function Section({title, children}){
  return <div><h3 className="text-base font-semibold mb-2">{title}</h3>{children}</div>
}
function Table({ columns, rows, emptyText }){
  if (!rows.length) return <div className="text-sm text-neutral-600">{emptyText}</div>
  return (
    <div className="overflow-auto rounded-xl border border-neutral-200">
      <table className="min-w-full text-sm">
        <thead className="bg-neutral-50 text-neutral-600">
          <tr>{columns.map(c => <th key={c} className="px-3 py-2 text-left font-medium whitespace-nowrap">{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r,i) => (
            <tr key={i} className={(i%2?'bg-white':'bg-neutral-50')}>
              {r.map((cell,j) => <td key={j} className="px-3 py-2 whitespace-nowrap">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Admin(){
  const { user, isAdmin } = useAuth()
  const [participants, setParticipants] = useState([])
  const [currentTask, setCurrentTask] = useState(null)
  const [responses, setResponses] = useState([])
  const [title, setTitle] = useState('')
  const [prompt, setPrompt] = useState('Please respond Yes or No.')
  const [inviteEmail, setInviteEmail] = useState('')

  useEffect(() => { completeEmailLinkSignInIfPresent() }, [])

  useEffect(() => {
    ;(async () => {
      if (!isAdmin) return
      const parts = await getParticipants()
      setParticipants(parts)
      const task = await getCurrentTask()
      setCurrentTask(task)
      if (task){
        const res = await getResponses(task.id)
        setResponses(res)
      } else {
        setResponses([])
      }
    })()
  }, [isAdmin])

  const submittedRolls = useMemo(() => new Set(responses.map(r => r.roll)), [responses])
  const pending = useMemo(() => participants.filter(p => !submittedRolls.has(p.roll)), [participants, submittedRolls])

  const completion = useMemo(() => {
    const total = participants.length || 0
    const done = responses.length || 0
    return { total, done, rate: total ? Math.round((done/total)*100) : 0 }
  }, [participants.length, responses.length])

  if (!user) {
    return (
      <div className="space-y-4">
        <Card>
          <h2 className="text-lg font-semibold">Admin Sign in</h2>
          <p className="text-sm text-neutral-600 mt-1">Only invited admins will see the dashboard after sign-in.</p>
          <div className="mt-3 flex gap-2">
            <button className="px-3 py-2 rounded-xl border text-sm bg-white" onClick={googleSignIn}>Sign in with Google</button>
          </div>
          <div className="mt-4">
            <label className="block text-sm font-medium">Or email link sign-in</label>
            <div className="flex gap-2 mt-1">
              <input className="flex-1 rounded-xl border border-neutral-300 px-3 py-2" placeholder="you@example.com" value={inviteEmail} onChange={(e)=>setInviteEmail(e.target.value)} />
              <button className="px-3 py-2 rounded-xl border text-sm bg-white" onClick={()=>emailLinkSignInStart(inviteEmail)}>Send Link</button>
            </div>
          </div>
        </Card>
        <Card>
          <p className="text-xs text-neutral-500">Tip: Ask an existing admin to add your email to <span className="font-mono">invites</span> with role <span className="font-mono">admin</span> before you sign in the first time.</p>
        </Card>
      </div>
    )
  }

  if (!isAdmin) {
    return (
      <Card>
        <h2 className="text-lg font-semibold">Access pending</h2>
        <p className="text-sm text-neutral-600 mt-1">Your account is signed in but not an admin yet. Ask an existing admin to invite you. Then sign out and sign in again.</p>
        <button className="mt-3 px-3 py-2 rounded-xl border text-sm bg-white" onClick={signOutUser}>Sign out</button>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Admin Dashboard</h2>
            <p className="text-xs text-neutral-500">{user.email}</p>
          </div>
          <button className="px-3 py-2 rounded-xl border text-sm bg-white" onClick={signOutUser}>Sign out</button>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold">Participant Sheet</h2>
        <p className="text-xs text-neutral-600 mt-1">Upload CSV with headers: <span className="font-mono">roll,name</span></p>
        <div className="mt-3 grid gap-2">
          <div className="flex gap-2">
            <button className="px-3 py-2 rounded-lg border text-sm"
              onClick={() => {
                const tmpl = "roll,name\n23HR001,Aryan Singh\n23HR002,Neha Verma\n23HR003,Rahul Mehta\n"
                const blob = new Blob([tmpl], { type: 'text/csv;charset=utf-8;' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url; a.download = 'participants_template.csv'; a.click(); URL.revokeObjectURL(url)
              }}>Download Template</button>

            <label className="px-3 py-2 rounded-lg border text-sm bg-white cursor-pointer">
              <input type="file" accept=".csv" className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const text = await file.text()
                  const rows = csvToRows(text)
                  await upsertParticipants(rows)
                  alert(`Uploaded ${rows.length} participants.`)
                  const parts = await getParticipants()
                  setParticipants(parts)
                }}
              /> Upload CSV
            </label>
          </div>
          <div className="text-xs text-neutral-600">
            Loaded: <span className="font-medium">{participants.length}</span> participants
          </div>
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold">Add a Task (Pulse Survey)</h2>
        <div className="mt-3 grid gap-3">
          <div>
            <label className="block text-sm font-medium">Task Title</label>
            <input value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="e.g., Daily Mood Check"
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div>
            <label className="block text-sm font-medium">Prompt (auto Yes/No)</label>
            <input value={prompt} onChange={(e)=>setPrompt(e.target.value)} placeholder="e.g., Are you feeling energised today?"
              className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-medium"
              onClick={async ()=>{
                if (!title.trim()) { alert('Please enter a Task Title.'); return }
                const id = await createTask({ title: title.trim(), prompt: prompt.trim() || 'Please respond Yes or No.' })
                setTitle('')
                const t = await getCurrentTask()
                setCurrentTask(t)
                alert(`Active task created: ${id}. Share link: ${window.location.origin}/s/${id}`)
              }}>Set as Active Task</button>

            {currentTask && (
              <button className="px-4 py-2 rounded-xl border"
                onClick={async ()=>{
                  await closeTask(currentTask.id)
                  setCurrentTask(null); setResponses([])
                  alert('Active task closed.')
                }}>Close Active</button>
            )}
          </div>

          {currentTask && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-sm">
              Active: <span className="font-medium">{currentTask.title}</span> <span className="text-neutral-500">(ID {currentTask.id})</span><br/>
              Share: <span className="font-mono">{window.location.origin}/s/{currentTask.id}</span>
            </div>
          )}
        </div>
      </Card>

      {currentTask && (
        <Card>
          <h2 className="text-lg font-semibold">Admin Dashboard</h2>
          <div className="rounded-2xl border p-3 bg-white mt-2">
            <div className="flex items-center justify-between text-sm">
              <div>
                <div className="text-neutral-500">Completion</div>
                <div className="text-xl font-semibold">{Math.round((responses.length/(participants.length||1))*100)}%</div>
              </div>
              <div className="text-right">
                <div className="text-neutral-500">Done / Total</div>
                <div className="text-xl font-semibold">{responses.length} / {participants.length}</div>
              </div>
            </div>
            <div className="mt-2 h-2 bg-neutral-100 rounded-full overflow-hidden">
              <div className="h-full bg-emerald-600" style={{ width: `${Math.min(Math.round((responses.length/(participants.length||1))*100), 100)}%` }} />
            </div>
          </div>

          <Section title="Submissions">
            <Table columns={['Roll','Name','Answer','Timestamp']}
              rows={responses.map(s => [s.roll, s.name || '—', s.answer, new Date(s.ts).toLocaleString()])}
              emptyText="No submissions yet." />
            <div className="flex gap-2 mt-2">
              <button className="px-3 py-2 rounded-lg border text-sm"
                onClick={()=>{
                  const csv = rowsToCSV(responses.map(s => ({roll:s.roll, name:s.name, answer:s.answer, ts:s.ts})), ['roll','name','answer','ts'])
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a'); a.href=url; a.download=`${currentTask.id}_submissions.csv`; a.click(); URL.revokeObjectURL(url)
                }}
              >Export Submissions CSV</button>
            </div>
          </Section>

          <Section title="Pending (Not Filled)">
            <Table columns={['Roll','Name']} rows={pending.map(p => [p.roll, p.name])} emptyText="Everyone has responded. Great!" />
            <div className="flex gap-2 mt-2">
              <button className="px-3 py-2 rounded-lg border text-sm"
                onClick={()=>{
                  const csv = rowsToCSV(pending, ['roll','name'])
                  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a'); a.href=url; a.download=`${currentTask.id}_pending.csv`; a.click(); URL.revokeObjectURL(url)
                }}
              >Export Pending CSV</button>
            </div>
          </Section>
        </Card>
      )}

      <Card>
        <h3 className="text-sm font-semibold">Invite Admin</h3>
        <p className="text-xs text-neutral-600 mt-1">Add admin's email to <span className="font-mono">invites</span> collection with role "admin" in Firestore. On first sign-in, the Cloud Function grants the admin claim automatically.</p>
        <ol className="text-sm text-neutral-700 list-decimal list-inside mt-2 space-y-1">
          <li>In Firebase Console → Firestore → invites → Add document</li>
          <li>Fields: <span className="font-mono">email</span> (string), <span className="font-mono">role</span> ("admin"), <span className="font-mono">invitedBy</span> (your email), <span className="font-mono">createdAt</span> (server timestamp optional)</li>
          <li>Ask them to sign in on /admin; they may need to sign out/in once to refresh claims.</li>
        </ol>
      </Card>
    </div>
  )
}
