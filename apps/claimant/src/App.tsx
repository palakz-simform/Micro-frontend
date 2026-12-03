// Claimant root component, exposed as './App' and mounted by the Shell at /claims/*.
// Default export: the Shell loads it with React.lazy, which expects { default: Component }.
import { Link, NavLink, Outlet, Route, Routes } from 'react-router'
import ClaimStatusBadge from './components/ClaimStatusBadge'

// /claims
function ClaimsPage() {
  return (
    <main>
      <h1>My claims</h1>
      <p>
        <ClaimStatusBadge status="DRAFT" /> <ClaimStatusBadge status="APPROVED" />
      </p>
      {/* Relative link: "new" from /claims → /claims/new. No "/claims" written anywhere. */}
      <Link to="new">New claim</Link>
    </main>
  )
}

// /claims/new
function NewClaimPage() {
  return (
    <main>
      <h1>New claim</h1>
      <Link to="..">Back to my claims</Link>
    </main>
  )
}

// Section frame: sub-navigation, then the active page in <Outlet />
function ClaimantLayout() {
  return (
    <section>
      <nav style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
        {/* "." = the section root. `end`: active only on /claims itself, not on /claims/new */}
        <NavLink to="." end>
          My claims
        </NavLink>
        <NavLink to="new">New claim</NavLink>
      </nav>
      <Outlet />
    </section>
  )
}

export default function App() {
  return (
    // Nested <Routes>: matches only the part of the URL AFTER the Shell's "claims/".
    // There is no <BrowserRouter> here: the remote uses the Shell's router.
    <Routes>
      {/* Layout route. path="/" anchors the layout's links to the section root (/claims).
          Without a path, links in the layout resolve from the FULL URL:
          on /claims/new, "new" → /claims/new/new and "." → /claims/new */}
      <Route path="/" element={<ClaimantLayout />}>
        <Route index element={<ClaimsPage />} />
        <Route path="new" element={<NewClaimPage />} />
      </Route>
    </Routes>
  )
}
