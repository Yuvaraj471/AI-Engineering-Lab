import api from "../../services/api"

export const getEvaluationDataset = async () => {
  const response = await api.get("/evaluation/dataset")
  return response.data
}

export const runEvaluation = async ({
  k = 5,
  includeQualityScores = true,
  sampleIndices = null,
} = {}) => {
  const payload = {
    k,
    include_quality_scores: includeQualityScores,
  }

  if (Array.isArray(sampleIndices) && sampleIndices.length > 0) {
    payload.sample_indices = sampleIndices
  }

  const response = await api.post("/evaluation/run", payload, {
    timeout: 120000,
  })
  return response.data
}
