
import { useState } from "react"
import { useDispatch, useSelector } from "react-redux"
import { Outlet, useNavigate } from "react-router-dom"

import { logout as logoutAction } from "../../features/auth/authSlice"
import { logoutDashboard } from "../../services/authService"
import Header from "./Header"
import Sidebar from "./Sidebar"

function MainLayout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const sidebarCollapsed = useSelector((state) => state.ui.sidebarCollapsed)
  const scanlinesEnabled = useSelector((state) => state.ui.scanlinesEnabled)

  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const handleLogout = async () => {
    try {
      await logoutDashboard()
    } catch (error) {
      console.error("Logout request failed:", error)
    } finally {
      dispatch(logoutAction())
      navigate("/login", { replace: true })
    }
  }

  return (
    <div className="dark relative min-h-screen bg-arcade-bg text-arcade-text">
      {/* Subtle Retro Grid & Optional Scanlines */}
      <div
        aria-hidden="true"
        className="arcade-grid-bg pointer-events-none fixed inset-0 z-0"
      />

      {scanlinesEnabled && (
        <div
          aria-hidden="true"
          className="arcade-scanlines pointer-events-none fixed inset-0 z-0"
        />
      )}

      <Sidebar
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div
        className={`relative z-10 flex min-h-screen flex-col transition-[margin] duration-200 motion-reduce:transition-none ${
          sidebarCollapsed ? "lg:ml-20" : "lg:ml-64"
        }`}
      >
        <Header
          onOpenMobileNav={() => setMobileNavOpen(true)}
          mobileNavOpen={mobileNavOpen}
          onLogout={handleLogout}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default MainLayout
