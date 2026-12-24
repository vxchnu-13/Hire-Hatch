import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/dejavu-sans/400.css'
import '@fontsource/dejavu-sans/700.css'
import '@fontsource/dejavu-serif/700.css'
import './index.css'
import Landing from './Landing.jsx'

createRoot(document.getElementById('root')).render(<StrictMode><Landing /></StrictMode>)
