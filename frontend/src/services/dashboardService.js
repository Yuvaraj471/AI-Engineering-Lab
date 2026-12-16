
import api from "./api"

export const getDashboardStatus = async () => {
  const response = await api.get("/api/v1/status")
  return response.data
}

export const getHealthStatus = async () => {
  const response = await api.get("/health")
  return response.data
}

export const getDashboardMetrics = async () => {
  const response = await api.get("/metrics")
  return response.data.metrics
}

export const getDashboardActivity = async (limit = 10) => {
  const response = await api.get("/dashboard/activity", {
    params: { limit },
  })

  return response.data
}