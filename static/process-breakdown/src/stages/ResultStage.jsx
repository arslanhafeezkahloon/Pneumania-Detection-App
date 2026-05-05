import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, AlertTriangle, BarChart2, Target } from 'lucide-react'
import Tooltip from '../components/Tooltip'
import { useImageData } from '../App'

const SCENARIOS = [
  { label: 'High Pneumonia',  prob: 0.89, color: '#ef4444' },
  { label: 'Borderline',      prob: 0.54, color: '#f59e0b' },
  { label: 'Clear Normal',    prob: 0.07, color: '#22c55e' },
  { label: 'Moderate Normal', prob: 0.31, color: '#3b82f6' },
]

function AnimatedNumber({ target, decimals = 4, duration = 1200 }) {
  const [val, setVal] = useState(0)
  useEffect(() => {
    const start = performance.now()
    const frame = (now) => {
      const t = Math.min((now - start) / duration, 1)
      const ease = 1 - Math.pow(1 - t, 3)
      setVal(target * ease)
      if (t < 1) requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }, [target, duration])
  return <span>{val.toFixed(decimals)}</span>
}

function ConfidenceBar({ label, value, color, delay = 0 }) {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setWidth(value * 100), delay + 200)
    return () => clearTimeout(t)
  }, [value, delay])

  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-mono" style={{ color }}>{(value * 100).toFixed(1)}%</span>
      </div>
      <div className="h-3 bg-slate-800 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: `linear-gradient(90deg, ${color}80, ${color})` }}
          initial={{ width: 0 }}
          animate={{ width: `${width}%` }}
          transition={{ duration: 1, delay: delay / 1000, ease: [0.4, 0, 0.2, 1] }}
        />
      </div>
    </div>
  )
}

export default function ResultStage() {
  const imageData = useImageData()

  const scenarios = imageData
    ? [
        { label: `Your Image (${imageData.label})`, prob: imageData.probability,
          color: imageData.label === 'PNEUMONIA' ? '#ef4444' : '#22c55e', real: true },
        ...SCENARIOS,
      ]
    : SCENARIOS

  const [scenario, setScenario] = useState(0)
  const sc = scenarios[scenario]
  const isPositive = sc.prob >= 0.5
  const normalProb = 1 - sc.prob

  return (
    <div className="space-y-5">

      {/* Scenario selector */}
      <div className="flex gap-2 flex-wrap">
        {scenarios.map((s, i) => (
          <button
            key={s.label}
            onClick={() => setScenario(i)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer
              ${scenario === i ? 'text-white border-transparent shadow-lg' : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'}`}
            style={scenario === i ? { background: s.color, boxShadow: `0 4px 16px ${s.color}40` } : {}}
          >
            {s.real ? '🔬 ' : ''}{s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* LEFT — Probability score */}
        <motion.div
          key={scenario}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-slate-900 border rounded-2xl p-5"
          style={{ borderColor: sc.color + '50' }}
        >
          <div className="flex items-center gap-2 mb-4">
            <Target size={18} style={{ color: sc.color }} />
            <h3 className="font-semibold text-slate-200">Softmax Probability Score</h3>
            <Tooltip text="The sigmoid output is the raw probability of PNEUMONIA. Values ≥0.5 are classified as PNEUMONIA, <0.5 as NORMAL." />
          </div>

          {/* Big probability display */}
          <div className="text-center py-6">
            <div className="text-xs text-slate-400 font-mono mb-2">P(PNEUMONIA)</div>
            <div className="text-6xl font-black font-mono" style={{ color: sc.color }}>
              <AnimatedNumber key={scenario} target={sc.prob} decimals={4} />
            </div>
            <div className="mt-3 flex items-center justify-center gap-2">
              {isPositive ? (
                <motion.div
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-900/30 border border-red-500/40"
                >
                  <AlertTriangle size={16} className="text-red-400" />
                  <span className="text-red-300 font-bold text-sm">PNEUMONIA DETECTED</span>
                </motion.div>
              ) : (
                <motion.div
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-green-900/30 border border-green-500/40"
                >
                  <CheckCircle size={16} className="text-green-400" />
                  <span className="text-green-300 font-bold text-sm">NORMAL</span>
                </motion.div>
              )}
            </div>
          </div>

          {/* Threshold indicator */}
          <div className="mt-2">
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>0.0 (NORMAL)</span>
              <span className="text-yellow-400">0.5 threshold</span>
              <span>1.0 (PNEUMONIA)</span>
            </div>
            <div className="relative h-4 bg-slate-800 rounded-full overflow-hidden">
              {/* Gradient track */}
              <div className="absolute inset-0 rounded-full"
                   style={{ background: 'linear-gradient(90deg, #22c55e, #f59e0b 50%, #ef4444)' }}
              />
              {/* Threshold line */}
              <div className="absolute top-0 bottom-0 w-0.5 bg-white/60 z-10" style={{ left: '50%' }} />
              {/* Pointer */}
              <motion.div
                className="absolute top-0 bottom-0 w-1 rounded-full bg-white z-20 shadow-lg"
                initial={{ left: '50%' }}
                animate={{ left: `${sc.prob * 100}%` }}
                transition={{ duration: 1, ease: [0.4, 0, 0.2, 1] }}
              />
            </div>
          </div>

          {/* Decision matrix */}
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            {[
              { label: 'Raw output',   val: sc.prob.toFixed(4),          color: sc.color },
              { label: 'Threshold',    val: '≥ 0.5',                     color: '#f59e0b' },
              { label: 'Decision',     val: isPositive ? 'PNEUMONIA' : 'NORMAL', color: sc.color },
              { label: 'Confidence',   val: `${(Math.max(sc.prob, normalProb) * 100).toFixed(1)}%`, color: '#a78bfa' },
            ].map(item => (
              <div key={item.label} className="bg-slate-800/60 border border-slate-700/50 rounded-lg px-3 py-2">
                <div className="text-slate-500">{item.label}</div>
                <div className="font-mono font-bold mt-0.5" style={{ color: item.color }}>{item.val}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* RIGHT — Bar chart */}
        <motion.div
          key={`chart-${scenario}`}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-slate-900 border border-slate-700 rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 mb-5">
            <BarChart2 size={18} className="text-blue-400" />
            <h3 className="font-semibold text-slate-200">Confidence Comparison</h3>
          </div>

          <div className="space-y-4">
            <ConfidenceBar label="🔴 PNEUMONIA" value={sc.prob}    color="#ef4444" delay={0} />
            <ConfidenceBar label="🟢 NORMAL"    value={normalProb} color="#22c55e" delay={200} />
          </div>

          {/* Visual bar chart */}
          <div className="mt-6 flex items-end gap-4 h-32 justify-center">
            {[
              { label: 'PNEUMONIA', value: sc.prob,    color: '#ef4444' },
              { label: 'NORMAL',    value: normalProb, color: '#22c55e' },
            ].map((bar) => (
              <div key={bar.label} className="flex flex-col items-center gap-2 flex-1">
                <span className="text-xs font-mono" style={{ color: bar.color }}>
                  {(bar.value * 100).toFixed(1)}%
                </span>
                <div className="w-full bg-slate-800 rounded-t-lg overflow-hidden flex items-end" style={{ height: 80 }}>
                  <motion.div
                    className="w-full rounded-t-lg"
                    style={{ background: `linear-gradient(180deg, ${bar.color}, ${bar.color}80)` }}
                    initial={{ height: 0 }}
                    animate={{ height: `${bar.value * 100}%` }}
                    transition={{ duration: 1.2, ease: [0.4, 0, 0.2, 1] }}
                  />
                </div>
                <span className="text-xs text-slate-400">{bar.label}</span>
              </div>
            ))}
          </div>

          {/* Interpretation */}
          <div className="mt-4 p-3 rounded-xl text-xs"
               style={{ background: sc.color + '15', border: `1px solid ${sc.color}30` }}>
            <p className="font-semibold" style={{ color: sc.color }}>Interpretation</p>
            <p className="text-slate-400 mt-1">
              {isPositive
                ? `The model is ${(sc.prob * 100).toFixed(1)}% confident this X-ray shows signs of pneumonia. Consult a medical professional.`
                : `The model is ${(normalProb * 100).toFixed(1)}% confident this X-ray appears normal. This is a model prediction only.`}
            </p>
          </div>
        </motion.div>
      </div>

      {/* Disclaimer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="flex items-center gap-3 p-4 bg-yellow-900/20 border border-yellow-500/30 rounded-2xl"
      >
        <AlertTriangle size={18} className="text-yellow-400 flex-shrink-0" />
        <p className="text-xs text-slate-400">
          <span className="text-yellow-300 font-semibold">Educational use only.</span>
          {' '}This model is a learning project. Real medical diagnosis requires qualified radiologists and clinical context.
        </p>
      </motion.div>
    </div>
  )
}
