import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Zap } from 'lucide-react'
import Tooltip from '../components/Tooltip'
import { useImageData } from '../App'

function PixelGrid({ size = 16, mode = 'raw', animated = false }) {
  const [pixels, setPixels] = useState(() => generatePixels(size, mode))
  useEffect(() => {
    if (!animated) return
    const t = setInterval(() => setPixels(generatePixels(size, mode)), 900)
    return () => clearInterval(t)
  }, [animated, mode, size])
  return (
    <div className="grid gap-px rounded-lg overflow-hidden border border-slate-700"
         style={{ gridTemplateColumns: `repeat(${size}, 1fr)` }}>
      {pixels.map((v, i) => (
        <div key={i} style={{
          background: mode === 'normalized'
            ? `rgba(96,165,250,${v})`
            : mode === 'gray'
            ? `rgb(${Math.round(v*255)},${Math.round(v*255)},${Math.round(v*255)})`
            : `rgb(${Math.round(v*200+30)},${Math.round(v*180)},${Math.round(v*160)})`,
          aspectRatio: '1',
        }} />
      ))}
    </div>
  )
}

function generatePixels(size, mode) {
  return Array.from({ length: size * size }, () => Math.random() * 0.8 + 0.1)
}

const STEPS = [
  { id: 'original',   label: 'Original Image',    badge: 'INPUT',  badgeColor: 'bg-slate-700 text-slate-300',         color: 'border-slate-600',      mode: 'raw' },
  { id: 'resize',     label: 'Resize → 224×224',  badge: 'STEP 1', badgeColor: 'bg-blue-900/60 text-blue-300',        color: 'border-blue-500/50',    mode: 'raw',
    tooltip: 'The model was trained on 224×224 images. Every input must match this exact size.' },
  { id: 'rgb',        label: 'Convert to RGB',     badge: 'STEP 2', badgeColor: 'bg-violet-900/60 text-violet-300',    color: 'border-violet-500/50',  mode: 'gray',
    tooltip: 'X-rays are often grayscale (1 channel). convert("RGB") duplicates it to 3 channels to match the model.' },
  { id: 'normalize',  label: 'Normalize ÷ 255',    badge: 'STEP 3', badgeColor: 'bg-emerald-900/60 text-emerald-300',  color: 'border-emerald-500/50', mode: 'normalized',
    tooltip: 'Dividing by 255 scales pixels from [0,255] to [0.0,1.0]. Small numbers help the network learn faster.' },
]

export default function PreprocessStage() {
  const imageData = useImageData()
  const [active, setActive] = useState(0)

  const origDesc = imageData
    ? `${imageData.orig_width} × ${imageData.orig_height} px · ${imageData.orig_mode} · ${imageData.file_size_kb} KB`
    : '1024 × 768 px · RGB · 284 KB'

  const rawSamples  = imageData?.raw_samples  ?? [187, 203, 142, 98, 211, 176, 89, 134]
  const normSamples = imageData?.norm_samples ?? [0.733, 0.796, 0.557, 0.384, 0.827, 0.690, 0.349, 0.525]

  return (
    <div className="space-y-6">

      {/* Step selector */}
      <div className="flex gap-2 flex-wrap">
        {STEPS.map((s, i) => (
          <button key={s.id} onClick={() => setActive(i)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold
                        border transition-all cursor-pointer
                        ${active === i
                          ? 'bg-blue-600 border-blue-500 text-white shadow-lg shadow-blue-500/20'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'}`}>
            <span className={`px-1.5 py-0.5 rounded text-[10px] ${s.badgeColor}`}>{s.badge}</span>
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* LEFT — Original */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
          className="bg-slate-900 border border-slate-700 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Original</span>
              <p className="text-sm text-slate-300 mt-0.5">{origDesc}</p>
            </div>
            <span className="px-2 py-1 bg-slate-700 text-slate-300 text-xs rounded-lg font-mono">INPUT</span>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-black"
               style={{ minHeight: 120 }}>
            {imageData ? (
              <>
                <img src={`data:image/jpeg;base64,${imageData.orig_b64}`}
                     alt="Original X-ray" className="w-full object-contain" style={{ maxHeight: 200 }} />
                <div className="scan-line" />
              </>
            ) : (
              <>
                <PixelGrid size={20} mode="raw" animated />
                <div className="scan-line" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-black/60 backdrop-blur-sm rounded-lg px-3 py-1.5 text-xs text-slate-300 font-mono">
                    Raw pixel values: 0 – 255
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1">
            {rawSamples.map((v, i) => (
              <div key={i} className="bg-slate-800 rounded px-2 py-1 text-center">
                <div className="text-xs font-mono text-orange-300">{v}</div>
                <div className="text-[10px] text-slate-500">px</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-2 text-center">
            {imageData ? 'Real pixel samples from your image' : 'Sample raw pixel values (0–255)'}
          </p>
        </motion.div>

        {/* RIGHT — AI View */}
        <motion.div key={active} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
          className={`bg-slate-900 border rounded-2xl p-5 ${STEPS[active].color}`}>
          <div className="flex items-center justify-between mb-3">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                AI View
                {STEPS[active].tooltip && <Tooltip text={STEPS[active].tooltip} />}
              </span>
              <p className="text-sm text-slate-300 mt-0.5">
                {active === 0 ? origDesc
                 : active === 1 ? '224 × 224 px · bilinear interpolation'
                 : active === 2 ? `${imageData?.orig_mode ?? 'RGB'} → RGB · 3 channels`
                 : `÷ 255 → [${imageData?.pixel_min_norm ?? '0.000'} – ${imageData?.pixel_max_norm ?? '1.000'}]`}
              </p>
            </div>
            <span className={`px-2 py-1 text-xs rounded-lg font-mono ${STEPS[active].badgeColor}`}>
              {STEPS[active].badge}
            </span>
          </div>

          <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-black"
               style={{ minHeight: 120 }}>
            {imageData && active === 1 ? (
              <>
                <img src={`data:image/jpeg;base64,${imageData.resized_b64}`}
                     alt="Resized 224x224" className="w-full object-contain" style={{ maxHeight: 200 }} />
                <div className="scan-line" />
                <div className="absolute bottom-2 right-2 bg-black/70 rounded px-2 py-0.5 text-[10px] text-blue-300 font-mono">
                  224 × 224 px
                </div>
              </>
            ) : imageData && active === 0 ? (
              <>
                <img src={`data:image/jpeg;base64,${imageData.orig_b64}`}
                     alt="Original" className="w-full object-contain" style={{ maxHeight: 200 }} />
                <div className="scan-line" />
              </>
            ) : (
              <>
                <PixelGrid size={20} mode={STEPS[active].mode} animated />
                <div className="scan-line" />
              </>
            )}
          </div>

          <div className="mt-3 grid grid-cols-4 gap-1">
            {(active === 2
              ? normSamples.map(v => ({ val: v.toFixed(4), color: 'text-emerald-300' }))
              : rawSamples.map(v => ({ val: v, color: 'text-violet-300' }))
            ).map((item, i) => (
              <div key={i} className="bg-slate-800 rounded px-2 py-1 text-center">
                <div className={`text-xs font-mono ${item.color}`}>{item.val}</div>
                <div className="text-[10px] text-slate-500">{active === 2 ? 'norm' : 'px'}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-2 text-center">
            {active === 2
              ? `Normalized values (${imageData?.pixel_min_norm ?? '0.000'} – ${imageData?.pixel_max_norm ?? '1.000'})`
              : 'Pixel values after transformation'}
          </p>
        </motion.div>
      </div>

      {/* Pipeline */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="flex items-center justify-center gap-3 py-3
                   bg-slate-900/60 border border-slate-700/50 rounded-2xl flex-wrap">
        {STEPS.map((s, i) => (
          <div key={s.id} className="flex items-center gap-3">
            <div onClick={() => setActive(i)}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl border transition-all cursor-pointer
                          ${active === i ? 'border-blue-500 bg-blue-900/20' : 'border-slate-700 bg-slate-800/40'}`}>
              <span className={`text-[10px] font-bold ${active === i ? 'text-blue-300' : 'text-slate-500'}`}>{s.badge}</span>
              <span className="text-xs text-slate-300 whitespace-nowrap">{s.label.split('→')[0].trim()}</span>
            </div>
            {i < STEPS.length - 1 && <ArrowRight size={16} className="text-slate-600 flex-shrink-0" />}
          </div>
        ))}
      </motion.div>

      {/* Final shape */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
        className="flex items-center gap-3 p-4 bg-emerald-900/20 border border-emerald-500/30 rounded-2xl">
        <Zap size={18} className="text-emerald-400 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-emerald-300">
            {imageData ? 'Actual array fed to your model' : 'Final array shape ready for model'}
          </p>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            shape: <span className="text-emerald-300">{imageData?.final_shape ?? '(1, 224, 224, 3)'}</span>
            &nbsp;· dtype: float32
            · values: [<span className="text-emerald-300">{imageData?.pixel_min_norm ?? '0.000'}</span>,
            <span className="text-emerald-300"> {imageData?.pixel_max_norm ?? '1.000'}</span>]
          </p>
        </div>
      </motion.div>
    </div>
  )
}
