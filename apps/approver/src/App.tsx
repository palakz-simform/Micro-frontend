// Approver root component, exposed as './App' (internal routes come in step 2.3).
// Default export: the Shell loads it with React.lazy, which expects { default: Component }.
export default function App() {
  return (
    <main>
      <h1>Approver</h1>
      <p>Remote application: approval queue, decided claims, approve and reject. Port :3002.</p>
    </main>
  )
}
