import api from "../../services/api"

export const getDocuments = async ({ skip = 0, limit = 50 } = {}) => {
  const response = await api.get("/documents", {
    params: { skip, limit },
  })
  return response.data
}

export const uploadDocument = async (
  file,
  { documentId, onUploadProgress } = {},
) => {
  const formData = new FormData()
  formData.append("file", file)

  if (documentId) {
    formData.append("document_id", documentId)
  }

  const response = await api.post("/documents/upload", formData, {
    headers: {
      // Clear default JSON Content-Type so the browser sets multipart/form-data with boundary
      "Content-Type": undefined,
    },
    timeout: 120000,
    onUploadProgress: (progressEvent) => {
      if (!onUploadProgress || !progressEvent.total) return
      const percent = Math.min(
        100,
        Math.round((progressEvent.loaded * 100) / progressEvent.total),
      )
      onUploadProgress(percent)
    },
  })

  return response.data
}

export const deleteDocument = async (documentId) => {
  const response = await api.delete(`/documents/${documentId}`)
  return response.data
}
