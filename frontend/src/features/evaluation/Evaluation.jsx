import { useEffect, useRef, useState } from "react"
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Database,
  FileText,
  Info,
  Loader2,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  X,
} from "lucide-react"
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

import { Button } from "../../components/ui/button"
import { getEvaluationDataset, runEvaluation } from "./evaluationService"

function getEvaluationError(err, fallback) {
  const status = err.response?.status

  if (status === 401) {
    return "Your dashboard session has expired. Please log in again."
  }
  if (status === 422 || status === 400) {
    return (
      err.response?.data?.detail ||
      "Invalid evaluation parameters. Choose K between 1 and 10 and at least one sample."
    )
  }
  if (status === 429) {
    return "Evaluation rate limit reached (5 runs/minute). Please wait before retrying."
  }

  return err.response?.data?.detail || fallback
}

function formatMetricPercent(value) {
  if (value === null || value === undefined) return null
  const num = Number(value)
  if (!Number.isFinite(num)) return null
  return `${(num * 100).toFixed(1)}%`
}

function QualityBadge({ score, status }) {
  const formatted = formatMetricPercent(score)

  if (status === "evaluated" && formatted !== null) {
    return (
      <span className="rounded border border-green-500/35 bg-green-500/10 px-2.5 py-1 font-mono text-xs font-bold text-green-300">
        {formatted}
      </span>
    )
  }

  if (status === "skipped") {
    return (
      <span className="rounded border border-arcade-border bg-arcade-bg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-arcade-text-muted">
        SKIPPED
      </span>
    )
  }

  return (
    <span className="rounded border border-arcade-secondary/40 bg-arcade-secondary/10 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-arcade-secondary">
      UNAVAILABLE
    </span>
  )
}

export default function Evaluation() {
  const [datasetSamples, setDatasetSamples] = useState([])
  const [datasetLoading, setDatasetLoading] = useState(true)
  const [datasetError, setDatasetError] = useState("")

  const [k, setK] = useState(5)
  const [includeQualityScores, setIncludeQualityScores] = useState(true)
  const [selectedIndices, setSelectedIndices] = useState([])

  const [running, setRunning] = useState(false)
  const [runError, setRunError] = useState("")
  const [evaluationResult, setEvaluationResult] = useState(null)

  const runningRef = useRef(false)

  useEffect(() => {
    let active = true

    const loadDataset = async () => {
      try {
        const data = await getEvaluationDataset()
        if (!active) return
        const samples = data.samples || []
        setDatasetSamples(samples)
        setSelectedIndices(samples.map((s) => s.index))
        setDatasetError("")
      } catch (err) {
        if (!active) return
        setDatasetError(
          getEvaluationError(
            err,
            "Unable to load the evaluation benchmark dataset.",
          ),
        )
      } finally {
        if (active) {
          setDatasetLoading(false)
        }
      }
    }

    loadDataset()

    return () => {
      active = false
    }
  }, [])

  const handleToggleSample = (index) => {
    if (running) return
    setSelectedIndices((prev) =>
      prev.includes(index)
        ? prev.filter((item) => item !== index)
        : [...prev, index].sort((a, b) => a - b),
    )
  }

  const handleRunEvaluation = async () => {
    if (runningRef.current || running) return

    if (datasetSamples.length > 0 && selectedIndices.length === 0) {
      setRunError("Select at least one benchmark sample to evaluate.")
      return
    }

    runningRef.current = true
    setRunning(true)
    setRunError("")

    try {
      const useAll =
        datasetSamples.length > 0 &&
        selectedIndices.length === datasetSamples.length

      const result = await runEvaluation({
        k,
        includeQualityScores,
        sampleIndices: useAll ? null : selectedIndices,
      })

      setEvaluationResult(result)
    } catch (err) {
      setRunError(
        getEvaluationError(err, "Evaluation run failed. Please try again."),
      )
    } finally {
      runningRef.current = false
      setRunning(false)
    }
  }

  const summary = evaluationResult?.summary || null
  const results = evaluationResult?.results || []

  const chartData = results.map((item) => ({
    name: `Sample #${item.index}`,
    "Precision@K": Number((item.precision_at_k * 100).toFixed(1)),
    "Recall@K": Number((item.recall_at_k * 100).toFixed(1)),
    MRR: Number((item.mean_reciprocal_rank * 100).toFixed(1)),
  }))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <Terminal className="h-4 w-4 text-arcade-accent" />
            <span className="font-mono text-[10px] font-bold tracking-[0.25em] text-arcade-secondary">
              RAG BENCHMARK // RETRIEVAL &amp; QUALITY SUITE
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <ClipboardCheck className="h-6 w-6 text-arcade-accent" />
            <h2 className="text-2xl font-black tracking-tight text-arcade-text-bright">
              Evaluation
            </h2>
          </div>

          <p className="mt-1.5 text-sm text-arcade-text-muted">
            Measure Qdrant retrieval precision, recall, MRR, and optional Gemini
            relevance &amp; faithfulness across the benchmark dataset.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleRunEvaluation}
          disabled={running || datasetLoading || datasetSamples.length === 0}
        >
          {running ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
              Running Evaluation...
            </>
          ) : (
            <>
              <Play className="mr-2 h-4 w-4" />
              Run Evaluation
            </>
          )}
        </Button>
      </div>

      {/* Supported vs Planned Scope Banner */}
      <div className="arcade-panel flex items-start gap-3 rounded-xl border-arcade-accent/30 px-5 py-3.5 text-xs text-arcade-text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-arcade-accent" />
        <p>
          <strong className="font-mono text-arcade-text">
            STATELESS EVALUATION:
          </strong>{" "}
          Runs execute live against Qdrant and Gemini and return results for the
          current session. Persistent evaluation history and cross-run
          comparisons are planned features not yet stored in PostgreSQL.
        </p>
      </div>

      {/* Configuration & Dataset Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
        {/* Run Configuration */}
        <section className="arcade-panel h-fit space-y-5 rounded-xl border-arcade-accent/25 p-5">
          <div className="flex items-center justify-between border-b border-arcade-border pb-3">
            <div>
              <h3 className="font-mono text-sm font-bold tracking-wider text-arcade-text-bright">
                RUN CONTROLS
              </h3>
              <p className="mt-1 text-xs text-arcade-text-muted">
                Configure retrieval depth and judge scoring
              </p>
            </div>
            <SlidersHorizontal className="h-4 w-4 text-arcade-accent" />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="eval-k-select"
                className="font-mono text-xs font-semibold uppercase tracking-wider text-arcade-text"
              >
                Retrieval Top-K
              </label>
              <span className="rounded border border-arcade-accent/35 bg-arcade-bg px-2 py-0.5 font-mono text-xs font-bold text-arcade-secondary">
                K = {k}
              </span>
            </div>

            <select
              id="eval-k-select"
              value={k}
              onChange={(event) => setK(Number(event.target.value))}
              disabled={running}
              className="w-full rounded-lg border border-arcade-border bg-arcade-bg px-3 py-2.5 text-sm text-arcade-text outline-none focus:border-arcade-accent"
            >
              {Array.from({ length: 10 }, (_, idx) => idx + 1).map((val) => (
                <option key={val} value={val}>
                  Top {val} retrieved chunk{val > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-lg border border-arcade-border bg-arcade-bg/70 p-3.5">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={includeQualityScores}
                onChange={(event) =>
                  setIncludeQualityScores(event.target.checked)
                }
                disabled={running}
                className="mt-0.5 h-4 w-4 accent-[#FF6B00]"
              />
              <div>
                <span className="block text-xs font-semibold text-arcade-text-bright">
                  Include Gemini Quality Scoring
                </span>
                <span className="mt-1 block text-[11px] leading-5 text-arcade-text-muted">
                  Generates answers and scores relevance &amp; faithfulness
                  (0–1). Disable for fast retrieval-only benchmarking.
                </span>
              </div>
            </label>
          </div>

          <div className="rounded-lg border border-arcade-border bg-arcade-bg/70 p-3.5 font-mono text-[11px] text-arcade-text-muted">
            <div className="flex items-center justify-between">
              <span>SELECTED SAMPLES</span>
              <span className="text-arcade-secondary">
                {selectedIndices.length} / {datasetSamples.length}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span>RATE LIMIT</span>
              <span className="text-arcade-text">5 RUNS / MIN</span>
            </div>
          </div>

          <Button
            type="button"
            className="w-full"
            onClick={handleRunEvaluation}
            disabled={
              running ||
              datasetLoading ||
              datasetSamples.length === 0 ||
              selectedIndices.length === 0
            }
          >
            {running ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin motion-reduce:animate-none" />
                Evaluating Samples...
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                Execute Evaluation
              </>
            )}
          </Button>
        </section>

        {/* Benchmark Dataset */}
        <section className="arcade-panel rounded-xl border-arcade-accent/25 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-arcade-border pb-3">
            <div>
              <h3 className="font-mono text-sm font-bold tracking-wider text-arcade-text-bright">
                BENCHMARK DATASET
              </h3>
              <p className="mt-1 text-xs text-arcade-text-muted">
                Questions and expected relevant chunks from{" "}
                <code className="font-mono text-arcade-secondary">
                  EVALUATION_DATASET
                </code>
              </p>
            </div>

            {datasetSamples.length > 0 && (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={running}
                  onClick={() =>
                    setSelectedIndices(datasetSamples.map((s) => s.index))
                  }
                >
                  Select all
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  disabled={running}
                  onClick={() => setSelectedIndices([])}
                >
                  Clear
                </Button>
              </div>
            )}
          </div>

          {datasetLoading ? (
            <div
              role="status"
              className="flex min-h-[180px] flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-arcade-accent/25 bg-arcade-bg/50"
            >
              <Loader2 className="h-6 w-6 animate-spin text-arcade-accent motion-reduce:animate-none" />
              <p className="font-mono text-xs text-arcade-text-muted">
                LOADING BENCHMARK DATASET...
              </p>
            </div>
          ) : datasetError ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-500/35 bg-red-500/10 p-4 text-xs text-red-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{datasetError}</span>
            </div>
          ) : datasetSamples.length === 0 ? (
            <p className="py-8 text-center text-xs text-arcade-text-muted">
              No benchmark samples configured.
            </p>
          ) : (
            <div className="space-y-3">
              {datasetSamples.map((sample) => {
                const isSelected = selectedIndices.includes(sample.index)

                return (
                  <label
                    key={sample.index}
                    className={`arcade-card flex cursor-pointer items-start gap-3 rounded-lg p-3.5 transition ${
                      isSelected
                        ? "border-arcade-accent/50 bg-arcade-accent/5"
                        : "opacity-75 hover:opacity-100"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleSample(sample.index)}
                      disabled={running}
                      className="mt-1 h-4 w-4 accent-[#FF6B00]"
                    />

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-arcade-accent">
                          SAMPLE #{sample.index}
                        </span>
                        {sample.relevant_chunks.map((chunk, idx) => (
                          <span
                            key={`${chunk.document_name}-${chunk.chunk_index}-${idx}`}
                            className="inline-flex items-center gap-1 rounded border border-arcade-border bg-arcade-bg px-2 py-0.5 font-mono text-[10px] text-arcade-secondary"
                          >
                            <FileText className="h-3 w-3 text-arcade-accent" />
                            {chunk.document_name} (chunk #{chunk.chunk_index})
                          </span>
                        ))}
                      </div>

                      <p className="mt-1.5 text-sm font-medium text-arcade-text-bright">
                        {sample.question}
                      </p>
                    </div>
                  </label>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* Run Error Alert */}
      {runError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-sm text-red-300"
        >
          <div className="flex min-w-0 flex-1 items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
            <p className="break-words">{runError}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleRunEvaluation}
              disabled={running}
            >
              <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
              Retry
            </Button>
            <button
              type="button"
              onClick={() => setRunError("")}
              aria-label="Dismiss evaluation error"
              className="rounded p-1 hover:bg-red-500/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Running Loader */}
      {running && (
        <div
          role="status"
          aria-live="polite"
          className="arcade-panel flex items-center gap-3 rounded-xl border-arcade-accent/40 bg-arcade-accent/5 p-5"
        >
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-arcade-accent motion-reduce:animate-none" />
          <div>
            <p className="font-mono text-xs font-bold tracking-wider text-arcade-accent">
              EVALUATION IN PROGRESS...
            </p>
            <p className="mt-0.5 text-xs text-arcade-text-muted">
              Executing Qdrant retrieval and calculating Precision@{k}, Recall@
              {k}, MRR
              {includeQualityScores
                ? ", plus Gemini relevance and faithfulness scores."
                : "."}
            </p>
          </div>
        </div>
      )}

      {/* Results Section */}
      {summary && !running && (
        <div className="space-y-6">
          {/* Summary KPI Grid */}
          <section className="arcade-perspective grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="arcade-card arcade-card-interactive rounded-xl p-4">
              <p className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
                AVG PRECISION@{summary.k}
              </p>
              <p className="mt-3 font-mono text-2xl font-black text-arcade-text">
                {formatMetricPercent(summary.avg_precision_at_k)}
              </p>
              <p className="mt-1 text-[11px] text-arcade-text-muted">
                {summary.total_samples} evaluated sample
                {summary.total_samples === 1 ? "" : "s"}
              </p>
            </div>

            <div className="arcade-card arcade-card-interactive rounded-xl p-4">
              <p className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
                AVG RECALL@{summary.k}
              </p>
              <p className="mt-3 font-mono text-2xl font-black text-arcade-secondary">
                {formatMetricPercent(summary.avg_recall_at_k)}
              </p>
              <p className="mt-1 text-[11px] text-arcade-text-muted">
                Ground-truth coverage
              </p>
            </div>

            <div className="arcade-card arcade-card-interactive rounded-xl p-4">
              <p className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
                AVG MRR
              </p>
              <p className="mt-3 font-mono text-2xl font-black text-arcade-accent">
                {formatMetricPercent(summary.avg_mrr)}
              </p>
              <p className="mt-1 text-[11px] text-arcade-text-muted">
                Mean Reciprocal Rank
              </p>
            </div>

            <div className="arcade-card arcade-card-interactive rounded-xl p-4">
              <p className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
                AVG RELEVANCE
              </p>
              <div className="mt-3">
                {summary.avg_relevance_score !== null ? (
                  <p className="font-mono text-2xl font-black text-green-400">
                    {formatMetricPercent(summary.avg_relevance_score)}
                  </p>
                ) : (
                  <p className="font-mono text-sm font-bold text-arcade-secondary">
                    UNAVAILABLE
                  </p>
                )}
              </div>
              <p className="mt-1 text-[11px] text-arcade-text-muted">
                Scored: {summary.relevance_evaluated_count}/
                {summary.total_samples}
              </p>
            </div>

            <div className="arcade-card arcade-card-interactive rounded-xl p-4">
              <p className="font-mono text-[10px] tracking-widest text-arcade-text-muted">
                AVG FAITHFULNESS
              </p>
              <div className="mt-3">
                {summary.avg_faithfulness_score !== null ? (
                  <p className="font-mono text-2xl font-black text-green-400">
                    {formatMetricPercent(summary.avg_faithfulness_score)}
                  </p>
                ) : (
                  <p className="font-mono text-sm font-bold text-arcade-secondary">
                    UNAVAILABLE
                  </p>
                )}
              </div>
              <p className="mt-1 text-[11px] text-arcade-text-muted">
                Scored: {summary.faithfulness_evaluated_count}/
                {summary.total_samples}
              </p>
            </div>
          </section>

          {/* Retrieval Chart */}
          {chartData.length > 0 && (
            <section className="arcade-panel rounded-xl border-arcade-accent/25 p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-mono text-sm font-bold tracking-wider text-arcade-text-bright">
                    RETRIEVAL PERFORMANCE BY SAMPLE (%)
                  </h3>
                  <p className="mt-1 text-xs text-arcade-text-muted">
                    Precision@{summary.k}, Recall@{summary.k}, and MRR across
                    evaluated queries
                  </p>
                </div>
                <Database className="h-4 w-4 text-arcade-accent" />
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 8, right: 16, left: -12, bottom: 0 }}
                  >
                    <CartesianGrid
                      stroke="#303030"
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#FFF1D6", fontSize: 11 }}
                      axisLine={{ stroke: "#303030" }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fill: "#A3A3A3", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                      unit="%"
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(255, 107, 0, 0.08)" }}
                      contentStyle={{
                        backgroundColor: "#151515",
                        border: "1px solid #FF6B00",
                        borderRadius: "8px",
                        color: "#FFF1D6",
                        fontSize: "12px",
                      }}
                      formatter={(val) => [`${val}%`]}
                    />
                    <Legend wrapperStyle={{ fontSize: "11px" }} />
                    <Bar
                      dataKey="Precision@K"
                      fill="#FF6B00"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="Recall@K"
                      fill="#FFAA00"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="MRR"
                      fill="#22C55E"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {/* Per-Sample Detailed Results */}
          <section className="space-y-4">
            <h3 className="font-mono text-sm font-bold tracking-[0.18em] text-arcade-text-bright">
              PER-SAMPLE BREAKDOWN ({results.length})
            </h3>

            {results.map((item) => (
              <article
                key={item.index}
                className="arcade-panel space-y-4 rounded-xl border-arcade-accent/25 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-arcade-border pb-3">
                  <div>
                    <span className="font-mono text-[10px] font-bold tracking-widest text-arcade-accent">
                      SAMPLE #{item.index} · {item.retrieved_count} CHUNKS
                      RETRIEVED
                    </span>
                    <h4 className="mt-1 text-base font-bold text-arcade-text-bright">
                      {item.question}
                    </h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span className="rounded border border-arcade-border bg-arcade-bg px-2.5 py-1 text-arcade-text">
                      P@{summary.k}: {formatMetricPercent(item.precision_at_k)}
                    </span>
                    <span className="rounded border border-arcade-border bg-arcade-bg px-2.5 py-1 text-arcade-secondary">
                      R@{summary.k}: {formatMetricPercent(item.recall_at_k)}
                    </span>
                    <span className="rounded border border-arcade-border bg-arcade-bg px-2.5 py-1 text-arcade-accent">
                      MRR: {formatMetricPercent(item.mean_reciprocal_rank)}
                    </span>
                  </div>
                </div>

                {/* Quality Scores */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-lg border border-arcade-border bg-arcade-bg/70 px-3.5 py-2.5">
                    <span className="font-mono text-xs text-arcade-text-muted">
                      ANSWER RELEVANCE
                    </span>
                    <QualityBadge
                      score={item.relevance_score}
                      status={item.relevance_status}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-arcade-border bg-arcade-bg/70 px-3.5 py-2.5">
                    <span className="font-mono text-xs text-arcade-text-muted">
                      ANSWER FAITHFULNESS
                    </span>
                    <QualityBadge
                      score={item.faithfulness_score}
                      status={item.faithfulness_status}
                    />
                  </div>
                </div>

                {item.quality_note && (
                  <p className="rounded-lg border border-arcade-secondary/30 bg-arcade-secondary/5 px-3 py-2 font-mono text-[11px] text-arcade-secondary">
                    NOTE: {item.quality_note}
                  </p>
                )}

                {item.generated_answer && (
                  <div className="rounded-lg border border-arcade-border bg-arcade-bg/60 p-3.5">
                    <p className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-arcade-accent">
                      <Sparkles className="h-3.5 w-3.5" />
                      GENERATED ANSWER
                    </p>
                    <p className="whitespace-pre-wrap text-xs leading-6 text-arcade-text">
                      {item.generated_answer}
                    </p>
                  </div>
                )}

                {/* Expected vs Retrieved Chunks */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-lg border border-arcade-border bg-arcade-bg/40 p-3">
                    <p className="mb-2 font-mono text-[10px] font-bold tracking-wider text-arcade-text-muted">
                      EXPECTED CHUNKS
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.expected_chunks.map((chunk, idx) => (
                        <span
                          key={idx}
                          className="rounded border border-arcade-border bg-arcade-panel px-2 py-0.5 font-mono text-[10px] text-arcade-text"
                        >
                          {chunk.document_name} #{chunk.chunk_index}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg border border-arcade-border bg-arcade-bg/40 p-3">
                    <p className="mb-2 font-mono text-[10px] font-bold tracking-wider text-arcade-text-muted">
                      RETRIEVED SOURCES
                    </p>
                    {item.retrieved_sources.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {item.retrieved_sources.map((src, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 rounded border border-arcade-accent/30 bg-arcade-accent/10 px-2 py-0.5 font-mono text-[10px] text-arcade-secondary"
                          >
                            <CheckCircle2 className="h-3 w-3 text-arcade-accent" />
                            {src.document_name} #{src.chunk_index} (
                            {Number(src.score).toFixed(2)})
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="font-mono text-[10px] text-arcade-text-muted">
                        No chunks retrieved above similarity threshold.
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </section>
        </div>
      )}
    </div>
  )
}
