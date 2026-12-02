// Entry point: only an async import of the real app.
// The dynamic import() makes webpack load bootstrap in a separate chunk. Module Federation (step 1.4+)
// uses that pause to set up shared modules (React) before any app code runs.
import('./bootstrap')
