'use client'
import { useEffect } from 'react'

// Se o link do convite/recuperação cair no /login, manda pro /definir-senha com o token.
export default function PegarConvite() {
  useEffect(() => {
    const h = window.location.hash
    const q = window.location.search
    if (h.includes('access_token') || /[?&]code=/.test(q) || /[?&]token_hash=/.test(q)) {
      window.location.replace('/definir-senha' + q + h)
    }
  }, [])
  return null
}
