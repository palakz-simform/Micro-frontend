// The frame around every page: header + nav, then the active route's content in <Outlet />.
// The Shell owns this; remotes only render inside the Outlet. (Styled with Tailwind in Phase 3.)
import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router'

const NAV = [
  { to: '/claims', label: 'My claims' },
  { to: '/approvals', label: 'Approvals' },
  { to: '/finance', label: 'Finance' },
]

export function ShellLayout() {
  return (
    <>
      <header style={{ display: 'flex', gap: 16, padding: 12, borderBottom: '1px solid #ddd' }}>
        <NavLink to="/" end>
          Expense Claims
        </NavLink>
        <nav style={{ display: 'flex', gap: 12 }}>
          {NAV.map((item) => (
            // NavLink knows when its URL is active, including nested URLs like /claims/new
            <NavLink
              key={item.to}
              to={item.to}
              style={({ isActive }) => ({ fontWeight: isActive ? 700 : 400 })}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <div style={{ padding: 12 }}>
        {/* Suspense here, not around <Routes>: while a remote downloads, only the content area
            shows the fallback and the header stays. (Step 2.4: one boundary per remote + retry.) */}
        <Suspense fallback={<p>Loading section…</p>}>
          <Outlet />
        </Suspense>
      </div>
    </>
  )
}
