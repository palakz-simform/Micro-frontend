// Shell route table: decides WHICH app owns a URL. Each remote decides what to show inside it.
import { lazy } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router'
import { ShellLayout } from './layout/ShellLayout'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'

// Route-level federation: a remote's whole app, downloaded only when its route is first visited
const ClaimantApp = lazy(() => import('claimant/App'))
const ApproverApp = lazy(() => import('approver/App'))
const FinanceApp = lazy(() => import('finance/App'))

export function App() {
  return (
    // The ONE router on the page. Remotes render inside it and (step 2.3) add nested <Routes>,
    // which only works because react-router is a shared singleton.
    <BrowserRouter>
      <Routes>
        {/* Layout route: no path, just wraps its children (header + <Outlet />) */}
        <Route element={<ShellLayout />}>
          <Route index element={<Home />} />
          {/* "/*" = this route and everything below it. The remote matches the rest. */}
          <Route path="claims/*" element={<ClaimantApp />} />
          <Route path="approvals/*" element={<ApproverApp />} />
          <Route path="finance/*" element={<FinanceApp />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
