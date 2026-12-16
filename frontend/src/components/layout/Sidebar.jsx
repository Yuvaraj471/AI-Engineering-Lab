
import { useEffect } from "react"
import {
  LayoutDashboard,
  Bot,
  MessageSquare,
  Database,
  ClipboardCheck,
  ChartNoAxesCombined,
  Settings,
  Gamepad2,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react"
import { useDispatch, useSelector } from "react-redux"
import { NavLink, useLocation } from "react-router-dom"

import { toggleSidebar } from "../../features/settings/uiSlice"
import Logo from "./Logo"

const navigation = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "AI Playground", path: "/playground", icon: Bot },
  { name: "RAG Chat", path: "/rag", icon: MessageSquare },
  { name: "Knowledge Base", path: "/knowledge-base", icon: Database },
  { name: "Evaluation", path: "/evaluation", icon: ClipboardCheck },
  { name: "Analytics", path: "/analytics", icon: ChartNoAxesCombined },
  { name: "Settings", path: "/settings", icon: Settings },
]

function SidebarNav({ collapsed = false, onNavigate }) {
  return (
    <nav aria-label="Main navigation" className="flex flex-col gap-1.5">
      {navigation.map((item) => {
        const Icon = item.icon

        return (
          <NavLink
            key={item.name}
            to={item.path}
            end={item.path === "/"}
            onClick={onNavigate}
            title={collapsed ? item.name : undefined}
            aria-label={collapsed ? item.name : undefined}
            className={({ isActive }) =>
              `group relative flex items-center rounded-lg border py-2.5 text-sm transition-all duration-200 motion-reduce:transition-none ${
                collapsed ? "justify-center px-2" : "gap-3 px-3"
              } ${
                isActive
                  ? "border-arcade-accent/50 bg-arcade-accent/12 font-bold text-arcade-secondary shadow-[0_0_15px_rgba(255,107,0,0.08)]"
                  : "border-transparent text-arcade-text-muted hover:border-arcade-accent/25 hover:bg-arcade-accent/5 hover:text-arcade-text"
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 h-5 w-1 rounded-r bg-arcade-accent shadow-[0_0_8px_#FF6B00]"
                  />
                )}

                <Icon
                  size={18}
                  className={`shrink-0 ${
                    isActive
                      ? "text-arcade-accent"
                      : "text-arcade-text-muted group-hover:text-arcade-accent"
                  }`}
                />

                {!collapsed && (
                  <>
                    <span className="truncate tracking-wide">{item.name}</span>

                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="ml-auto h-2 w-2 shrink-0 bg-arcade-accent shadow-[0_0_8px_#FF6B00]"
                      />
                    )}
                  </>
                )}
              </>
            )}
          </NavLink>
        )
      })}
    </nav>
  )
}

function SidebarFooter({ collapsed = false }) {
  if (collapsed) {
    return (
      <div className="mt-auto flex flex-col items-center gap-2 rounded-lg border border-arcade-accent/30 bg-arcade-panel py-3">
        <span
          aria-hidden="true"
          className="h-2 w-2 animate-pulse rounded-full bg-arcade-accent shadow-[0_0_8px_#FF6B00] motion-reduce:animate-none"
        />
        <span className="font-mono text-[9px] text-arcade-secondary">
          v1.3
        </span>
      </div>
    )
  }

  return (
    <div className="mt-auto">
      <div className="rounded-lg border border-arcade-accent/30 bg-arcade-panel p-4 shadow-[0_0_20px_rgba(255,107,0,0.04)]">
        <div className="mb-2.5 flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-2 w-2 animate-pulse rounded-full bg-arcade-accent shadow-[0_0_8px_#FF6B00] motion-reduce:animate-none"
          />
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-arcade-accent">
            System Online
          </p>
        </div>

        <p className="font-mono text-xs font-bold tracking-wide text-arcade-text">
          AI ENGINEERING LAB
        </p>

        <div className="mt-2 flex items-center justify-between">
          <p className="text-[10px] text-arcade-text-muted">
            Platform Version
          </p>
          <p className="font-mono text-[10px] text-arcade-secondary">v1.3.0</p>
        </div>

        <div className="mt-3 h-1 overflow-hidden rounded-full bg-arcade-border">
          <div className="h-full w-full bg-arcade-accent shadow-[0_0_8px_#FF6B00]" />
        </div>
      </div>

      <p className="mt-3 text-center font-mono text-[9px] tracking-widest text-arcade-text-muted/70">
        INSERT COIN // BUILD INTELLIGENCE
      </p>
    </div>
  )
}

function Sidebar({ mobileOpen = false, onCloseMobile }) {
  const dispatch = useDispatch()
  const location = useLocation()
  const collapsed = useSelector((state) => state.ui.sidebarCollapsed)

  useEffect(() => {
    if (!mobileOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCloseMobile?.()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [mobileOpen, onCloseMobile])

  useEffect(() => {
    if (mobileOpen) {
      onCloseMobile?.()
    }
    // Close drawer automatically whenever the active route changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname])

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`fixed left-0 top-0 z-40 hidden h-screen flex-col border-r border-arcade-border bg-arcade-bg py-5 transition-[width,padding] duration-200 motion-reduce:transition-none lg:flex ${
          collapsed ? "w-20 px-3" : "w-64 px-5"
        }`}
      >
        <div
          className={`mb-6 flex items-center border-b border-arcade-border pb-5 ${
            collapsed ? "flex-col gap-3" : "justify-between gap-2"
          }`}
        >
          <Logo showName={!collapsed} />

          <button
            type="button"
            onClick={() => dispatch(toggleSidebar())}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-arcade-border bg-arcade-panel text-arcade-text-muted transition hover:border-arcade-accent/60 hover:text-arcade-accent"
          >
            {collapsed ? (
              <PanelLeftOpen size={15} />
            ) : (
              <PanelLeftClose size={15} />
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="mb-3 flex items-center gap-2 px-3">
            <Gamepad2 size={14} className="text-arcade-accent" />
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-arcade-accent">
              Main Menu
            </p>
          </div>
        )}

        <div className="flex-1 overflow-y-auto pr-0.5">
          <SidebarNav collapsed={collapsed} />
        </div>

        <SidebarFooter collapsed={collapsed} />
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
          />

          <aside
            id="mobile-sidebar-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-arcade-accent/35 bg-arcade-bg px-5 py-5 shadow-2xl"
          >
            <div className="mb-6 flex items-center justify-between gap-2 border-b border-arcade-border pb-5">
              <Logo showName />

              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-arcade-border bg-arcade-panel text-arcade-text-muted transition hover:border-arcade-accent/60 hover:text-arcade-accent"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mb-3 flex items-center gap-2 px-3">
              <Gamepad2 size={14} className="text-arcade-accent" />
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-arcade-accent">
                Main Menu
              </p>
            </div>

            <div className="flex-1 overflow-y-auto">
              <SidebarNav collapsed={false} onNavigate={onCloseMobile} />
            </div>

            <SidebarFooter collapsed={false} />
          </aside>
        </div>
      )}
    </>
  )
}

export default Sidebar
