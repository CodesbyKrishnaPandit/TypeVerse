import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="eyebrow">Signal lost</p>
      <h1 className="mt-3 text-3xl font-semibold text-white">404 — Sector not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        This coordinates point to empty space. Head back to the dashboard and pick a mission.
      </p>
      <Link to="/" className="btn btn-primary mt-6">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to home
      </Link>
    </div>
  )
}
