// Finance root component, exposed as './App' (internal routes come in step 2.3).
// Default export: the Shell loads it with React.lazy, which expects { default: Component }.
export default function App() {
  return (
    <main>
      <h1>Finance</h1>
      <p>Remote application (read-only): dashboard, approved claims, CSV export. Port :3003.</p>
    </main>
  )
}
