import React, { useMemo, useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getCurrentTask, getTaskById, submitResponse, getParticipants } from '../lib/db.js'

function Card({children}){
  return <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-4">{children}</div>
}

export default function Survey(){
  const { taskId } = useParams()
  const navigate = useNavigate()
  const [task, setTask] = useState(null)
  const [participants, setParticipants] = useState([])
  const [roll, setRoll] = useState('')
  const [answer, setAnswer] = useState('Yes')

  useEffect(() => {
    (async () => {
      const t = taskId === 'current' ? await getCurrentTask() : await getTaskById(taskId)
      setTask(t)
      const parts = await getParticipants()
      setParticipants(parts)
    })()
  }, [taskId])

  const matched = useMemo(() => {
    if (!roll) return null
    const u = roll.trim().toUpperCase()
    return participants.find(p => p.roll === u) || null
  }, [roll, participants])

  if (!task) {
    return (
      <Card>
        <h2 className="text-lg font-semibold">No active survey</h2>
        <p className="text-sm text-neutral-600 mt-1">Admin may not have created/activated a task yet.</p>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-lg font-semibold">{task.title}</h2>
        <p className="text-xs text-neutral-500">Task ID: {task.id}</p>
        <p className="text-sm text-neutral-700 mt-2">{task.prompt}</p>
      </Card>

      <Card>
        <label className="block text-sm font-medium">Roll Number</label>
        <input
          inputMode="text"
          autoCapitalize="characters"
          value={roll}
          onChange={(e) => setRoll(e.target.value.toUpperCase())}
          placeholder="e.g., 23HR001"
          className="mt-1 w-full rounded-xl border border-neutral-300 px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <div className="mt-2 text-xs text-neutral-600 min-h-4">
          {matched ? (
            <span>Detected: <span className="font-medium">{matched.name}</span></span>
          ) : roll ? (
            <span className="text-amber-700">Roll not found in list. You can still submit.</span>
          ) : null}
        </div>

        <div className="mt-4">
          <span className="block text-sm font-medium mb-1">Your Answer</span>
          <div className="grid grid-cols-2 gap-2">
            {['Yes','No'].map(opt => (
              <button key={opt}
                className={(answer===opt?'bg-emerald-600 text-white border-emerald-600':'bg-white text-neutral-800 border-neutral-300') + ' py-3 rounded-xl border text-sm'}
                onClick={() => setAnswer(opt)}>{opt}</button>
            ))}
          </div>
        </div>

        <button
          onClick={async () => {
            const r = roll.trim().toUpperCase()
            if (!r) { alert('Please enter your Roll Number.'); return }
            await submitResponse({ taskId: task.id, roll: r, name: matched?.name || '', answer })
            setRoll(''); setAnswer('Yes')
            alert('Response recorded. Thank you!')
          }}
          className="mt-4 w-full py-3 rounded-xl bg-emerald-600 text-white font-medium shadow-sm"
        >
          Submit Response
        </button>
      </Card>

      <Card>
        <h3 className="text-sm font-semibold">Privacy</h3>
        <p className="text-xs text-neutral-600 mt-1">
          Responses are stored in Firestore for the active task.
        </p>
      </Card>
    </div>
  )
}
