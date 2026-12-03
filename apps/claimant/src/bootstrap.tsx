// STANDALONE entry (localhost:3001 only). The Shell never runs this file: it imports
// './App' directly and gives it the Shell's router.
//
// So in standalone mode this file plays the Shell's part:
//   Shell:      <BrowserRouter> → <Route path="claims/*">  → App
//   standalone: <BrowserRouter> → <Route path="/claims/*"> → App   (same mount path, same URLs)
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import App from './App'

// Where the Shell mounts this remote (PLAN §9)
const MOUNT_PATH = '/claims'

const container = document.getElementById('root')
if (!container) {
  throw new Error('#root element not found in index.html')
}

const root = createRoot(container)
root.render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path={`${MOUNT_PATH}/*`} element={<App />} />
        {/* localhost:3001/ (or any other URL) → /claims */}
        <Route path="*" element={<Navigate to={MOUNT_PATH} replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
