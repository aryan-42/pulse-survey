import { db } from './firebase.js'
import {
  collection, doc, getDoc, getDocs, query, where, addDoc, setDoc, serverTimestamp, orderBy, limit
} from 'firebase/firestore'

export async function getCurrentTask(){
  const q = query(collection(db, 'tasks'), where('status', '==', 'active'), orderBy('createdAt', 'desc'), limit(1))
  const snap = await getDocs(q)
  if (snap.empty) return null
  const d = snap.docs[0]
  return { id: d.id, ...d.data() }
}

export async function getTaskById(taskId){
  const ref = doc(db, 'tasks', taskId)
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  return { id: snap.id, ...snap.data() }
}

export async function createTask({ title, prompt }){
  const ref = await addDoc(collection(db, 'tasks'), {
    title, prompt, status: 'active', createdAt: serverTimestamp()
  })
  return ref.id
}

export async function closeTask(taskId){
  const ref = doc(db, 'tasks', taskId)
  await setDoc(ref, { status: 'closed' }, { merge: true })
}

export async function submitResponse({ taskId, roll, name, answer }){
  await addDoc(collection(db, 'responses'), {
    taskId, roll, name: name || '', answer, ts: new Date().toISOString()
  })
}

export async function getResponses(taskId){
  const q = query(collection(db, 'responses'), where('taskId', '==', taskId))
  const snap = await getDocs(q)
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function getParticipants(){
  const snap = await getDocs(collection(db, 'participants'))
  return snap.docs.map(d => ({ id: d.id, ...d.data() }))
}

export async function upsertParticipants(rows){
  // Use roll as document ID (normalized uppercase) for easy diff
  const batch = []
  for (const r of rows){
    const id = (r.roll || '').toUpperCase()
    if (!id) continue
    batch.push(setDoc(doc(db, 'participants', id), { roll: id, name: r.name || '' }, { merge: true }))
  }
  // Firestore doesn't support await Promise.allSettled across thousands easily, but here it's fine.
  await Promise.all(batch)
}

// Small CSV helpers for client-side parsing
export function csvToRows(csv){
  if (!csv?.trim()) return []
  const lines = csv.replace(/\r/g, '').split('\n').filter(Boolean)
  const header = lines[0].split(',').map(h => h.trim().toLowerCase())
  const rollIdx = header.findIndex(h => ['roll','rollno','roll_number','rollnumber'].includes(h))
  const nameIdx = header.findIndex(h => ['name','full_name','fullname'].includes(h))
  const out = []
  for (let i=1;i<lines.length;i++){
    const parts = lines[i].split(',').map(x => x.trim())
    const roll = (parts[rollIdx] || '').toUpperCase()
    const name = parts[nameIdx] || ''
    if (roll) out.push({ roll, name })
  }
  return out
}

export function rowsToCSV(rows, header){
  const h = header.join(',')
  const body = rows.map(r => header.map(k => (r[k] ?? '').toString().replaceAll(',', ' ')).join(',')).join('\n')
  return [h, body].filter(Boolean).join('\n')
}
