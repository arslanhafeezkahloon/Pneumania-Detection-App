import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Brain, Layers, Zap, ChevronRight } from 'lucide-react'
import Tooltip from '../components/Tooltip'
import { useImageData } from '../App'

const LAYERS = [
  { id: 'input',   label: 'Input',       shape: '224×224×3',  color: '#3b82f6', filters: null,  type: 'input' },
  { id: 'conv1',   label: 'Conv2D',      shape: '224×224×32', color: '#8b5cf6', filters: 32,    type: 'conv',
    tooltip: 'A 3×3 filter slides across the image detecting edges, textures, and patterns. 32 different filters = 32 different features detected.' },
  { id: 'pool1',   label: 'MaxPool',     shape: '112×112×32', color: '#6366f1', filters: null,  type: 'pool',
    tooltip: 'Takes the maximum value in each 2×2 block, halving the spatial dimensions. Reduces computation and makes detection position-independent.' },
  { id: 'conv2',   label: 'Conv2D',      shape: '112×112×64', color: '#a855f7', filters: 64,    type: 'conv' },
  { id: 'pool2',   label: 'MaxPool',     shape: '56×56×64',   color: '#6366f1', filters: null,  type: 'pool' },
  { id: 'conv3',   label: 'Conv2D',      shape: '56×56×128',  color: '#ec4899', filters: 128,   type: 'conv' },
  { id: 'pool3',   label: 'MaxPool',     shape: '28×28×128',  color: '#6366f1', filters: null,  type: 'pool' },
  { id: 'flat',    label: 'Flatten',     shape: '100352',     color: '#f59e0b', filters: null,  type: 'flat',
    tooltip: 'Unrolls the 3D feature volume (28×28×128 = 100,352 numbers) into a 1D list so Dense layers can process it.' },
  { id: 'dense1',  label: 'Dense',       shape: '128',        color: '#10b981', filters: 128,   type: 'dense',
    tooltip: 'Every neuron connects to every input. 128 neurons learn which combinations of features indicate pneumonia.' },
  { id: 'drop',    label: 'Dropout',     shape: '128',        color: '#64748b', filters: null,  type: 'drop',
    tooltip: 'Randomly disables 50% of neurons during training, forcing the network to learn redundant patterns and preventing overfitting.' },
  { id: 'output',  label: 'Sigmoid',     shape: '1',          color: '#ef4444', filters: null,  type: 'output',
    tooltip: 'Sigmoid squashes any number to [0,1]. The output is the probability of PNEUMONIA. ≥0.5 = PNEUMONIA, <0.5 = NORMAL.' },
]

// Feature map grid
function FeatureMap({ label, color, size = 8 }) {
  const [cells] = useState(() =>
    Array.from({ length: size * size }, () => Math.random())
  )
  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className="grid gap-px rounded overflow-hidden border"
        style={{
          gridTemplateColumns: `repeat(${size}, 1fr)`,
          borderColor: color + '40',
          width: 64, height: 64,
        }}
      >
        {cells.map((v, i) => (
          <div key={i} style={{ background: `${color}${Math.round(v * 200 + 30).toString(16).padStart(2,'0')}` }} />
        ))}
      </div>
      <span className="text-[10px] text-slate-500">{label}</span>
    </div>
  )
}

export default function CNNStage() {
  const imageData = useImageData()
  const [activeLayer, setActive] = useState(0)
  const [flowing, setFlowing]    = useState(true)
  const [tick, setTick]          = useState(0)

  // Auto-advance through layers
  useEffect(() => {
    if (!flowing) return
    const t = setInterval(() => {
      setActive(a => (a + 1) % LAYERS.length)
      setTick(t => t + 1)
    }, 900)
    return () => clearInterval(t)
  }, [flowing])

  const layer = LAYERS[activeLayer]

  return (
    <div className="space-y-5">

      {/* Architecture diagram */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-slate-900 border border-slate-700 rounded-2xl p-5"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Brain size={18} className="text-violet-400" />
            <h3 className="font-semibold text-slate-200">Neural Network Architecture</h3>
            <Tooltip text="Data flows left to right through each layer. Each layer transforms the data, extracting increasingly complex features." />
          </div>
          <button
            onClick={() => setFlowing(f => !f)}
            className={`text-xs px-3 py-1.5 rounded-lg border font-semibold transition-all cursor-pointer
              ${flowing
                ? 'bg-violet-900/40 border-violet-500/50 text-violet-300'
                : 'bg-slate-800 border-slate-600 text-slate-400'}`}
          >
            {flowing ? '⏸ Pause' : '▶ Play'}
          </button>
        </div>

        {/* Layer nodes */}
        <div className="flex items-center gap-1 overflow-x-auto pb-2">
          {LAYERS.map((l, i) => (
            <div key={l.id} className="flex items-center gap-1 flex-shrink-0">
              <motion.button
                onClick={() => { setActive(i); setFlowing(false) }}
                animate={activeLayer === i ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col items-center gap-1 cursor-pointer group"
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center
                               border-2 transition-all node-pulse
                               ${activeLayer === i ? 'border-white shadow-lg' : 'border-transparent opacity-60'}`}
                  style={{
                    background: l.color + '30',
                    borderColor: activeLayer === i ? l.color : 'transparent',
                    boxShadow: activeLayer === i ? `0 0 16px ${l.color}60` : 'none',
                  }}
                >
                  <span className="text-[10px] font-bold" style={{ color: l.color }}>
                    {l.type === 'conv' ? 'C' : l.type === 'pool' ? 'P' :
                     l.type === 'dense' ? 'D' : l.type === 'flat' ? 'F' :
                     l.type === 'drop' ? '⊘' : l.type === 'output' ? 'σ' : '→'}
                  </span>
                </div>
                <span className="text-[9px] text-slate-500 group-hover:text-slate-300 transition-colors">
                  {l.label}
                </span>
              </motion.button>

              {/* Flow connector */}
              {i < LAYERS.length - 1 && (
                <div className="relative w-6 h-1 bg-slate-800 rounded-full flex-shrink-0">
                  {activeLayer === i && flowing && (
                    <motion.div
                      key={tick}
                      className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full"
                      style={{ background: l.color }}
                      initial={{ left: 0, opacity: 1 }}
                      animate={{ left: '100%', opacity: 0 }}
                      transition={{ duration: 0.5 }}
                    />
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Active layer detail */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeLayer}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
          className="bg-slate-900 border rounded-2xl p-5"
          style={{ borderColor: layer.color + '50' }}
        >
          <div className="flex items-start justify-between mb-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ background: layer.color }} />
                <h3 className="font-bold text-slate-100">{layer.label} Layer</h3>
                {layer.tooltip && <Tooltip text={layer.tooltip} />}
              </div>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Output shape: <span style={{ color: layer.color }}>{layer.shape}</span>
                {layer.filters && <span className="ml-3 text-slate-500">· {layer.filters} filters</span>}
              </p>
            </div>
            <span className="text-xs px-2 py-1 rounded-lg font-mono"
                  style={{ background: layer.color + '20', color: layer.color }}>
              Layer {activeLayer + 1}/{LAYERS.length}
            </span>
          </div>

          {/* Conv layer — show feature maps */}
          {layer.type === 'conv' && (
            <div>
              <p className="text-xs text-slate-400 mb-3 flex items-center gap-1">
                <Layers size={12} /> Feature maps (sample of {layer.filters} filters)
                <Tooltip text="Each feature map shows what one filter detected — edges, curves, textures, or complex patterns." />
              </p>
              <div className="flex gap-3 flex-wrap">
                {['Edges', 'Curves', 'Texture', 'Bright', 'Dark', 'Diagonal'].map((lbl, i) => (
                  <FeatureMap key={lbl} label={lbl} color={layer.color} size={8} />
                ))}
              </div>
            </div>
          )}

          {/* Pool layer */}
          {layer.type === 'pool' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-slate-400 mb-2">Before pooling</p>
                <FeatureMap label="4×4 block" color="#6366f1" size={8} />
              </div>
              <div>
                <p className="text-xs text-slate-400 mb-2">After pooling (max)</p>
                <FeatureMap label="2×2 result" color="#6366f1" size={4} />
              </div>
              <div className="col-span-2 text-xs text-slate-500 bg-slate-800/60 rounded-lg p-3 font-mono">
                pool_size=(2,2) → spatial dims halved · {layer.shape.split('×')[0]}×{layer.shape.split('×')[1]} output
              </div>
            </div>
          )}

          {/* Flatten */}
          {layer.type === 'flat' && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="text-xs text-slate-400 font-mono bg-slate-800 rounded-lg px-3 py-2">
                  28 × 28 × 128 = <span className="text-yellow-300">100,352</span> values
                </div>
                <ChevronRight size={16} className="text-slate-600" />
                <div className="text-xs text-slate-400 font-mono bg-slate-800 rounded-lg px-3 py-2">
                  1D vector: <span className="text-yellow-300">[v₁, v₂, … v₁₀₀₃₅₂]</span>
                </div>
              </div>
              <div className="flex gap-1 overflow-hidden rounded-lg">
                {Array.from({ length: 40 }, (_, i) => (
                  <motion.div
                    key={i}
                    className="flex-1 h-8 rounded-sm"
                    style={{ background: `hsl(${i * 9}, 70%, 50%)`, opacity: 0.7 }}
                    animate={{ scaleY: [0.3, 1, 0.3] }}
                    transition={{ duration: 1.5, delay: i * 0.04, repeat: Infinity }}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Dense */}
          {layer.type === 'dense' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                128 neurons · each connected to all 100,352 inputs · ReLU activation
                <Tooltip text="ReLU(x) = max(0, x). It removes negative values, adding non-linearity so the network can learn complex patterns." />
              </p>
              <div className="flex gap-1.5 flex-wrap">
                {Array.from({ length: 32 }, (_, i) => (
                  <motion.div
                    key={i}
                    className="w-5 h-5 rounded-full border-2"
                    style={{ borderColor: '#10b981', background: '#10b98120' }}
                    animate={{ opacity: [0.4, 1, 0.4], scale: [0.9, 1.1, 0.9] }}
                    transition={{ duration: 1.2, delay: i * 0.05, repeat: Infinity }}
                  />
                ))}
                <span className="text-xs text-slate-500 self-center ml-1">… +96 more</span>
              </div>
            </div>
          )}

          {/* Dropout */}
          {layer.type === 'drop' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                50% of neurons randomly disabled during training
                <Tooltip text="Dropout prevents overfitting by forcing the network to not rely on any single neuron. It's disabled during inference." />
              </p>
              <div className="flex gap-1.5 flex-wrap">
                {Array.from({ length: 32 }, (_, i) => {
                  const off = Math.random() > 0.5
                  return (
                    <motion.div
                      key={i}
                      className="w-5 h-5 rounded-full border-2"
                      style={{
                        borderColor: off ? '#334155' : '#64748b',
                        background: off ? 'transparent' : '#64748b30',
                        opacity: off ? 0.2 : 1,
                      }}
                      animate={{ opacity: off ? [0.2, 0.1, 0.2] : [0.8, 1, 0.8] }}
                      transition={{ duration: 1.5, delay: i * 0.04, repeat: Infinity }}
                    />
                  )
                })}
              </div>
              <p className="text-xs text-slate-500 font-mono">
                Active: ~64 neurons &nbsp;|&nbsp; Dropped: ~64 neurons
              </p>
            </div>
          )}

          {/* Output */}
          {layer.type === 'output' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-400">
                sigmoid(x) = 1 / (1 + e⁻ˣ) → output always in [0.0, 1.0]
                <Tooltip text="Sigmoid maps any real number to a probability between 0 and 1. Values ≥0.5 are classified as PNEUMONIA." />
              </p>
              <div className="flex items-center gap-4">
                <div className="flex-1 bg-slate-800 rounded-xl p-4 text-center border border-red-500/30">
                  <div className="text-3xl font-black text-red-400">0.89</div>
                  <div className="text-xs text-slate-400 mt-1">P(PNEUMONIA)</div>
                  <div className="text-xs text-red-300 font-semibold mt-1">→ PNEUMONIA ✓</div>
                </div>
                <div className="text-slate-600 text-2xl">≥ 0.5</div>
                <div className="flex-1 bg-slate-800 rounded-xl p-4 text-center border border-slate-600">
                  <div className="text-3xl font-black text-slate-400">0.11</div>
                  <div className="text-xs text-slate-400 mt-1">P(NORMAL)</div>
                  <div className="text-xs text-slate-500 font-semibold mt-1">= 1 − 0.89</div>
                </div>
              </div>
            </div>
          )}

          {/* Input */}
          {layer.type === 'input' && (
            <div className="text-xs text-slate-400 font-mono bg-slate-800/60 rounded-lg p-3">
              Tensor shape: <span className="text-blue-300">(1, 224, 224, 3)</span>
              &nbsp;· dtype: float32 · values: [0.0, 1.0]
              <br />
              batch_size=1 · height=224 · width=224 · channels=3 (RGB)
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Inference note */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="flex items-center gap-3 p-4 bg-violet-900/20 border border-violet-500/30 rounded-2xl"
      >
        <Zap size={18} className="text-violet-400 flex-shrink-0" />
        <div>
          <p className="text-sm font-semibold text-violet-300">
            Inference
            <Tooltip text="Inference is running a trained model on new data to get a prediction. No weights are updated — only a forward pass." />
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            model.predict(img_array, verbose=0) — forward pass only, no backpropagation
            {imageData && (
              <span className="ml-2 text-violet-300 font-semibold">
                → Result: {imageData.label} ({imageData.confidence}% confidence)
              </span>
            )}
          </p>
        </div>
      </motion.div>
    </div>
  )
}
