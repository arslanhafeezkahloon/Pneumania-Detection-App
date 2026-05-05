import { useState, useEffect, createContext, useContext } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, Cpu, Brain, BarChart2, ChevronRight, Home, Loader2 } from 'lucide-react'
import UploadStage     from './stages/UploadStage'
import PreprocessStage from './stages/PreprocessStage'
import CNNStage        from './stages/CNNStage'
import ResultStage     from './stages/ResultStage'

// ── Shared context so all stages can access the real image data ───────────────
export const ImageContext = createContext(null)
export const useImageData = () => useContext(ImageContext)

const STAGES = [
  { id: 'upload',     label: 'Upload',     icon: Upload,    color: '#3b82f6', desc: 'File stream, metadata & secure transfer',       component: UploadStage },
  { id: 'preprocess', label: 'Preprocess', icon: Cpu,       color: '#8b5cf6', desc: 'Resize · RGB convert · Normalize ÷255',         component: PreprocessStage },
  { id: 'cnn',        label: 'CNN Model',  icon: Brain,     color: '#ec4899', desc: 'Conv layers · Pooling · Dense · Inference',      component: CNNStage },
  { id: 'result',     label: 'Result',     icon: BarChart2, color: '#10b981', desc: 'Probability score · Decision matrix',            component: ResultStage },
]

export default function App() {
  const params    = new URLSearchParams(window.location.search)
  const initStage = Math.max(0, STAGES.findIndex(s => s.id === params.get('stage')))
  const filename  = params.get('file')   || null
  const urlProb   = parseFloat(params.get('prob')  || '0')
  const urlLabel  = params.get('label')  || null
  const urlConf   = parseFloat(params.get('conf')  || '0')

  const [active,    setActive]    = useState(initStage)
  const [imageData, setImageData] = useState(null)   // real data from /api/image-data
  const [loading,   setLoading]   = useState(!!filename)
  const [error,     setError]     = useState(null)

  // Fetch real image data from Flask API when a filename is provided
  useEffect(() => {
    if (!filename) return
    setLoading(true)
    fetch(`/api/image-data/${filename}`)
      .then(r => r.json())
      .then(data => {
        if (data.error) throw new Error(data.error)
        // Merge URL prediction params into the data object
        setImageData({
          ...data,
          probability: urlProb,
          label:       urlLabel,
          confidence:  urlConf,
        })
        setLoading(false)
      })
      .catch(e => {
        setError(e.message)
        setLoading(false)
      })
  }, [filename])

  const stage = STAGES[active]
  const StageComponent = stage.component

  return (
    <ImageContext.Provider value={imageData}>
      <div className="min-h-screen bg-[#0a0f1e] text-slate-200">

        {/* Animated background */}
        <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
          {[...Array(6)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full opacity-10"
              style={{
                width: 200 + i * 80, height: 200 + i * 80,
                background: `radial-gradient(circle, ${STAGES[i % 4].color}, transparent)`,
                left: `${10 + i * 15}%`, top: `${5 + i * 12}%`,
              }}
              animate={{ scale: [1, 1.2, 1], opacity: [0.05, 0.12, 0.05] }}
              transition={{ duration: 4 + i, repeat: Infinity, delay: i * 0.7 }}
            />
          ))}
        </div>

        {/* Header */}
        <header className="relative z-10 border-b border-slate-800 bg-slate-950/80 backdrop-blur-xl">
          <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <motion.div
                animate={{ rotate: [0, 5, -5, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="text-2xl"
              >🫁</motion.div>
              <div>
                <h1 className="font-bold text-slate-100 text-lg leading-tight">Process Breakdown</h1>
                <p className="text-xs text-slate-500">
                  {imageData
                    ? `Live analysis · ${imageData.filename} · ${imageData.orig_width}×${imageData.orig_height}px`
                    : 'Pneumonia Detection AI · Pipeline View'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {imageData && (
                <span className={`text-xs px-2.5 py-1 rounded-lg font-bold border
                  ${imageData.label === 'PNEUMONIA'
                    ? 'bg-red-900/30 border-red-500/40 text-red-300'
                    : 'bg-green-900/30 border-green-500/40 text-green-300'}`}>
                  {imageData.label === 'PNEUMONIA' ? '🔴' : '🟢'} {imageData.label}
                </span>
              )}
              <a href="/" className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200
                                     px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500
                                     transition-all bg-slate-900/60">
                <Home size={13} /> Back to App
              </a>
            </div>
          </div>
        </header>

        {/* Loading state */}
        {loading && (
          <div className="relative z-10 flex flex-col items-center justify-center py-24 gap-4">
            <Loader2 size={40} className="text-blue-400 animate-spin" />
            <p className="text-slate-400 text-sm">Loading real image data…</p>
          </div>
        )}

        {/* Error state */}
        {error && !loading && (
          <div className="relative z-10 max-w-lg mx-auto mt-12 p-4 bg-red-900/20 border border-red-500/30 rounded-2xl text-center">
            <p className="text-red-300 font-semibold">Could not load image data</p>
            <p className="text-slate-400 text-xs mt-1">{error}</p>
          </div>
        )}

        {/* Main content */}
        {!loading && (
          <div className="relative z-10 max-w-6xl mx-auto px-4 py-6 flex gap-6">

            {/* Sidebar */}
            <aside className="w-56 flex-shrink-0 hidden md:block">
              <div className="sticky top-6 space-y-2">
                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold px-2 mb-3">
                  Pipeline Stages
                </p>
                {STAGES.map((s, i) => {
                  const Icon = s.icon
                  const isActive = active === i
                  return (
                    <motion.button
                      key={s.id}
                      onClick={() => setActive(i)}
                      whileHover={{ x: 2 }}
                      whileTap={{ scale: 0.98 }}
                      className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl border text-left
                                   transition-all cursor-pointer
                                   ${isActive
                                     ? 'border-transparent text-white'
                                     : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-600'}`}
                      style={isActive ? {
                        background: `linear-gradient(135deg, ${s.color}25, ${s.color}10)`,
                        borderColor: s.color + '60',
                        boxShadow: `0 0 20px ${s.color}20`,
                      } : {}}
                    >
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                           style={{ background: isActive ? s.color + '30' : '#1e293b' }}>
                        <Icon size={15} style={{ color: isActive ? s.color : '#64748b' }} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{s.label}</div>
                        <div className="text-[10px] text-slate-500 truncate mt-0.5">{s.desc}</div>
                      </div>
                      {isActive && <ChevronRight size={14} className="ml-auto flex-shrink-0" style={{ color: s.color }} />}
                    </motion.button>
                  )
                })}

                {/* Real image thumbnail in sidebar */}
                {imageData && (
                  <div className="mt-4 p-2 bg-slate-900 border border-slate-700 rounded-xl">
                    <p className="text-[10px] text-slate-500 mb-1.5 px-1">Your X-Ray</p>
                    <img
                      src={`data:image/jpeg;base64,${imageData.orig_b64}`}
                      alt="Uploaded X-ray"
                      className="w-full rounded-lg border border-slate-700 object-contain"
                      style={{ maxHeight: 120 }}
                    />
                    <p className="text-[10px] text-slate-500 mt-1.5 px-1 font-mono truncate">
                      {imageData.orig_width}×{imageData.orig_height} · {imageData.file_size_kb} KB
                    </p>
                  </div>
                )}

                {/* Progress */}
                <div className="mt-4 px-2">
                  <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                    <span>Progress</span><span>{active + 1}/{STAGES.length}</span>
                  </div>
                  <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-emerald-500"
                      animate={{ width: `${((active + 1) / STAGES.length) * 100}%` }}
                      transition={{ duration: 0.4 }}
                    />
                  </div>
                </div>
              </div>
            </aside>

            {/* Main */}
            <main className="flex-1 min-w-0">

              {/* Mobile stepper */}
              <div className="flex gap-2 mb-5 md:hidden overflow-x-auto pb-1">
                {STAGES.map((s, i) => {
                  const Icon = s.icon
                  return (
                    <button key={s.id} onClick={() => setActive(i)}
                      className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold
                                   border flex-shrink-0 transition-all cursor-pointer
                                   ${active === i ? 'text-white border-transparent' : 'bg-slate-900 border-slate-700 text-slate-400'}`}
                      style={active === i ? { background: s.color, borderColor: s.color } : {}}>
                      <Icon size={13} />{s.label}
                    </button>
                  )
                })}
              </div>

              {/* Real image banner — shown when actual image is loaded */}
              {imageData && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 flex items-center gap-3 px-4 py-3
                             bg-violet-900/20 border border-violet-500/30 rounded-2xl"
                >
                  <span className="text-lg">🔬</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-violet-300">
                      Showing real processing of your uploaded image
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                      {imageData.filename} · {imageData.orig_width}×{imageData.orig_height}px ·
                      {imageData.orig_mode} · {imageData.file_size_kb} KB
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-lg font-bold flex-shrink-0
                    ${imageData.label === 'PNEUMONIA'
                      ? 'bg-red-900/40 text-red-300'
                      : 'bg-green-900/40 text-green-300'}`}>
                    {imageData.confidence}% {imageData.label}
                  </span>
                </motion.div>
              )}

              {/* Stage header */}
              <motion.div
                key={active}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 p-4 rounded-2xl border"
                style={{
                  background: `linear-gradient(135deg, ${stage.color}15, transparent)`,
                  borderColor: stage.color + '40',
                }}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                       style={{ background: stage.color + '25' }}>
                    <stage.icon size={20} style={{ color: stage.color }} />
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-100 text-lg">Stage {active + 1}: {stage.label}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">{stage.desc}</p>
                  </div>
                  <div className="ml-auto flex gap-2">
                    {active > 0 && (
                      <button onClick={() => setActive(a => a - 1)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700
                                   text-slate-400 hover:text-slate-200 hover:border-slate-500 transition-all cursor-pointer">
                        ← Prev
                      </button>
                    )}
                    {active < STAGES.length - 1 && (
                      <button onClick={() => setActive(a => a + 1)}
                        className="text-xs px-3 py-1.5 rounded-lg text-white font-semibold transition-all cursor-pointer"
                        style={{ background: stage.color }}>
                        Next →
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Stage content */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.3 }}
                >
                  <StageComponent />
                </motion.div>
              </AnimatePresence>

            </main>
          </div>
        )}
      </div>
    </ImageContext.Provider>
  )
}
