import api from "./api"

export const loginDashboard = async (password) => {
  const response = await api.post("/auth/login", { password })
  return response.data
}

export const logoutDashboard = async () => {
  const response = await api.post("/auth/logout")
  return response.data
}

export const verifyDashboardSession = async () => {
  const response = await api.get("/dashboard/activity", {
    params: { limit: 1 },
  })
  return response.data
}