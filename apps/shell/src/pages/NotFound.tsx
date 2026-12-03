// Shell-owned 404 for URLs no section claims. (Unknown URLs *inside* a section, like
// /claims/oops, are that remote's job in step 2.3.)
import { Link } from 'react-router'

export function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <Link to="/">Go home</Link>
    </main>
  )
}
