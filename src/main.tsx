import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App'
import Proof from './dungeon/Proof'

createRoot(document.getElementById('root')!).render(<StrictMode>{location.search.includes('proof') ? <Proof /> : <App />}</StrictMode>)
