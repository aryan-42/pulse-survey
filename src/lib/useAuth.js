import { useEffect, useState } from 'react'
import { auth } from './firebase.js'
import { onAuthStateChanged, getIdTokenResult } from 'firebase/auth'

export function useAuth(){
  const [user, setUser] = useState(null)
  const [claims, setClaims] = useState(null)

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u)
      if (u) {
        const token = await getIdTokenResult(u, true) // force refresh to pick up custom claim
        setClaims(token.claims || {})
      } else {
        setClaims(null)
      }
    })
    return () => unsub()
  }, [])

  const isAdmin = !!claims?.role && claims.role === 'admin'
  return { user, isAdmin, claims }
}
