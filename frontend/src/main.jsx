import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

function App() {
  const [status, setStatus] = useState('checking…')
  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setStatus(d.status))
      .catch(() => setStatus('unreachable. Start the backend on port 8000.'))
  }, [])
  return (
    <main className="p-10">
      <h1 className="font-serif text-3xl font-bold">HireHatch</h1>
      <p className="mt-2">API: {status}</p>
    </main>
  )
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
