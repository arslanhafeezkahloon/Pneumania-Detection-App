import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, FileImage, Shield, CheckCircle, Wifi } from 'lucide-react'
import Tooltip from '../components/Tooltip'
import { useImageData } from '../App'

export default function UploadStage() {
  const imageData = useImageData()   // real data from Flask API (or null)

  // Build metadata from real data if available, else use mock
  const metadata = imageData ? [
    { key: 'Filename',    value: imageData.filename },
    { key: 'Format',      value: `JPEG / ${imageData.orig_mode}` },
    { key: 'Dimensions',  value: `${imageData.orig_width} × ${imageData.orig_height} px` },
    { key: 'File Size',   value: `${imageData.file_size_kb} KB` },
    { key: 'Color Mode',  value: imageData.orig_mode },
    { key: 'MIME Type',   value: 'image/jpeg' },
    { key: 'Target Size', value: '224 × 224 px (after resize)' },
    { key: 'Normalised',  value: `${imageData.pixel_min_norm} – ${imageData.pixel_max_norm}` },
  ] : [
    { key: 'Filename',    value: 'chest_xray_patient.jpeg' },
    { key: 'Format',      value: 'JPEG / RGB' },
    { key: 'Dimensions',  value: '1024 × 768 px' },
    { key: 'File Size',   value: '284 KB' },
    { key: 'Color Mode',  value: 'RGB' },
    { key: 'MIME Type',   value: 'image/jpeg' },
    { key: 'Target Size', value: '224 × 224 px (after resize)' },
    { key: 'Normalised',  value: '0.000 – 1.000' },
  ]

  const headerHex = imageData?.header_hex ?? [
    'FF D8 FF E0', '00 10 4A 46', '49 46 00 01',
    '01 00 00 01', '00 01 00 00', 'FF DB 00 43',
    '00 08 06 06', '07 06 05 08', '07 07 07 09',
  ]

  const [progress, setProgress] = useState(0)
  const [phase, setPhase]       = useState('idle')
  const [visibleRows, setVisible] = useState(0)

  useEffect(() => {
    const t = setInterval(() => {
      setVisible(v => { if (v >= metadata.length) { clearInterval(t); return v } return v + 1 })
    }, 110)
    return () => clearInterval(t)
  }, [imageData])

  function startUpload() {
    setProgress(0); setPhase('uploading')
    const t = setInterval(() => {
      setProgress(p => {
        if (p >= 100) {
          clearInterval(t); setPhase('verifying')
          setTimeout(() => setPhase('done'), 1200)
          return 100
        }
        return p + Math.random() * 6 + 2
      })
    }, 80)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

      {/* LEFT — File Metadata */}
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
        className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <FileImage size={18} className="text-blue-400" />
          <h3 className="font-semibold text-slate-200">
            {imageData ? 'Real File Metadata' : 'File Metadata'}
          </h3>
          <Tooltip text="Metadata is information about the file itself — its size, format, and dimensions — not the image content." />
          {imageData && (
            <span className="ml-auto text-[10px] px-2 py-0.5 bg-violet-900/40 text-violet-300 rounded-full border border-violet-500/30">
              LIVE
            </span>
          )}
        </div>

        <div className="space-y-1">
          {metadata.map((row, i) => (
            <AnimatePresence key={row.key}>
              {i < visibleRows && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                  className="flex justify-between items-center py-1.5 px-3
                             rounded-lg bg-slate-800/60 border border-slate-700/50"
                >
                  <span className="text-xs text-slate-400 font-mono">{row.key}</span>
                  <span className="text-xs text-blue-300 font-mono">{row.value}</span>
                </motion.div>
              )}
            </AnimatePresence>
          ))}
        </div>

        {/* JPEG Header bytes — real or mock */}
        <div className="mt-4">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
              {imageData ? 'Real JPEG Header Bytes' : 'JPEG Header Bytes'}
            </span>
            <Tooltip text="Every JPEG starts with FF D8 FF — the 'magic bytes' that identify the file format. These are the actual first bytes of your uploaded file." />
          </div>
          <div className="grid grid-cols-3 gap-1">
            {headerHex.map((b, i) => (
              <motion.div key={i}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                transition={{ delay: 0.8 + i * 0.07 }}
                className="bg-slate-800 border border-slate-700 rounded px-2 py-1
                           text-xs font-mono text-emerald-400 text-center">
                {b}
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>

      {/* RIGHT — Secure Upload */}
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-slate-900 border border-slate-700 rounded-2xl p-5 flex flex-col">
        <div className="flex items-center gap-2 mb-4">
          <Shield size={18} className="text-emerald-400" />
          <h3 className="font-semibold text-slate-200">Secure Upload Pipeline</h3>
          <Tooltip text="Files are validated for type and size, then saved with a unique UUID filename to prevent collisions." />
        </div>

        {/* Image preview — real or placeholder */}
        <div className="flex justify-center my-3">
          {imageData ? (
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              className="relative rounded-xl overflow-hidden border-2 border-blue-500/50 glow-blue"
              style={{ width: 100, height: 100 }}
            >
              <img
                src={`data:image/jpeg;base64,${imageData.orig_b64}`}
                alt="Your X-ray"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              <div className="absolute bottom-1 left-0 right-0 text-center text-[9px] text-blue-200 font-mono">
                {imageData.orig_width}×{imageData.orig_height}
              </div>
            </motion.div>
          ) : (
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              className="w-20 h-24 bg-slate-800 border-2 border-blue-500/50
                         rounded-xl flex flex-col items-center justify-center glow-blue"
            >
              <FileImage size={32} className="text-blue-400" />
              <span className="text-xs text-slate-400 mt-1 font-mono">.jpeg</span>
            </motion.div>
          )}
        </div>

        {/* Validation steps */}
        {['Validate file type (JPG/PNG)', 'Check file size ≤ 10 MB', 'Generate UUID filename', 'Save to static/uploads/'].map((step, i) => (
          <motion.div key={step}
            initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 + i * 0.15 }}
            className="flex items-center gap-3 py-2 px-3 mb-1
                       bg-slate-800/60 border border-slate-700/50 rounded-lg">
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold
              ${imageData || phase === 'done' ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-400'}`}>
              {imageData || phase === 'done' ? '✓' : i + 1}
            </div>
            <span className="text-xs text-slate-300">{step}</span>
          </motion.div>
        ))}

        {/* Progress bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Upload progress</span>
            <span>{imageData ? '100' : Math.min(100, Math.round(progress))}%</span>
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500"
              style={{ width: imageData ? '100%' : `${Math.min(100, progress)}%` }}
              transition={{ duration: 0.1 }}
            />
          </div>
        </div>

        {/* Status */}
        <div className="mt-3 flex items-center gap-2 text-xs">
          {imageData ? (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
              className="text-emerald-400 flex items-center gap-1">
              <CheckCircle size={12} /> File uploaded and saved — {imageData.file_size_kb} KB
            </motion.span>
          ) : phase === 'idle' ? (
            <span className="text-slate-500">Click below to simulate</span>
          ) : phase === 'uploading' ? (
            <span className="text-blue-400 flex items-center gap-1">
              <Wifi size={12} className="animate-pulse" /> Transferring…
            </span>
          ) : phase === 'verifying' ? (
            <span className="text-yellow-400 flex items-center gap-1">
              <Shield size={12} className="animate-spin" /> Verifying…
            </span>
          ) : (
            <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
              className="text-emerald-400 flex items-center gap-1">
              <CheckCircle size={12} /> Upload complete
            </motion.span>
          )}
        </div>

        {!imageData && (
          <button onClick={startUpload}
            disabled={phase === 'uploading' || phase === 'verifying'}
            className="mt-4 flex items-center justify-center gap-2 py-2.5 px-4
                       bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700
                       disabled:text-slate-500 text-white text-sm font-semibold
                       rounded-xl transition-all cursor-pointer disabled:cursor-not-allowed">
            <Upload size={15} />
            {phase === 'idle' || phase === 'done' ? 'Simulate Upload' : 'Uploading…'}
          </button>
        )}
      </motion.div>
    </div>
  )
}
