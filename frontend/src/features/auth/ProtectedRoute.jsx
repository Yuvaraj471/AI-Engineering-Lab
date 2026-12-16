
import { useEffect } from "react"
import { useDispatch, useSelector } from "react-redux"
import { Navigate } from "react-router-dom"
import { verifyDashboardSession } from "../../services/authService"
import { setAuthenticated, logout } from "./authSlice"

export default function ProtectedRoute({ children }) {
  const dispatch = useDispatch()
  const { isAuthenticated, isLoading } = useSelector(
    (state) => state.auth
  )

  useEffect(() => {
    let active = true

    const verifySession = async () => {
      try {
        await verifyDashboardSession()
        if (active) dispatch(setAuthenticated(true))
      } catch {
        if (active) dispatch(logout())
      }
    }

    verifySession()

    return () => {
      active = false
    }
  }, [dispatch])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0D0D0D] flex items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#FF6B00]/20 border-t-[#FF6B00]" />
          <p className="mt-4 text-sm text-gray-400">
            Verifying secure session...
          </p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}
