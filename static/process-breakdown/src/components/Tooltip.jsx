import { useState } from 'react'
import { Info } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

export default function Tooltip({ text }) {
  const [show, setShow] = useState(false)
  return (
    <span className="relative inline-flex items-center ml-1 cursor-help"
          onMouseEnter={() => setShow(true)}
          onMouseLeave={() => setShow(false)}>
      <Info size={13} className="text-blue-400 opacity-70 hover:opacity-100 transition-opacity" />
      <AnimatePresence>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50
                       w-56 bg-slate-800 border border-slate-600 rounded-lg
                       px-3 py-2 text-xs text-slate-300 shadow-xl pointer-events-none"
          >
            <div className="absolute top-full left-1/2 -translate-x-1/2
                            border-4 border-transparent border-t-slate-600" />
            {text}
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  )
}
