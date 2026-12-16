
import axios from "axios"

const DASHBOARD_SESSION_PATH_PREFIXES = [
  "/dashboard",
  "/api/v1/dashboard",
  "/playground",
  "/api/v1/playground",
  "/documents",
  "/api/v1/documents",
  "/rag",
  "/api/v1/rag",
  "/evaluation",
  "/api/v1/evaluation",
  "/history",
  "/api/v1/history",
]

let unauthorizedHandler = null

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = typeof handler === "function" ? handler : null
}

function normalizeRequestPath(url = "") {
  if (!url) return ""

  try {
    const parsed = new URL(url, api.defaults.baseURL || "http://localhost")
    return parsed.pathname
  } catch {
    return String(url).split("?")[0]
  }
}

function isDashboardSessionEndpoint(url) {
  const pathname = normalizeRequestPath(url)

  return DASHBOARD_SESSION_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8001",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
  withCredentials: true,
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      isDashboardSessionEndpoint(error.config?.url) &&
      unauthorizedHandler
    ) {
      unauthorizedHandler()
    }

    return Promise.reject(error)
  },
)

export default api
