// import { motion, AnimatePresence } from "framer-motion"
// import { X } from "lucide-react"

// interface AlertProps {
//   show: boolean
//   type?: "success" | "error" | "warning" | "info"
//   message: string
//   onClose: () => void
// }

// const styles = {
//   success: "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400",
//   error: "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-400",
//   warning: "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400",
//   info: "bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-400"
// }

// export default function Alert({
//   show,
//   type = "info",
//   message,
//   onClose
// }: AlertProps) {

//   return (
//     <AnimatePresence>
//       {show && (
//         <motion.div
//           initial={{ opacity: 0, y: -30, scale: 0.95 }}
//           animate={{ opacity: 1, y: 0, scale: 1 }}
//           exit={{ opacity: 0, y: -20, scale: 0.95 }}
//           transition={{ duration: 0.3 }}
//           className={`flex items-center justify-between gap-4 p-4 rounded-2xl border backdrop-blur-xl shadow-lg
//           ${styles[type]}
//           bg-white/70 dark:bg-slate-900/70`}
//         >
//           <span className="text-sm font-medium">
//             {message}
//           </span>

//           <button
//             onClick={onClose}
//             className="opacity-70 hover:opacity-100 transition"
//           >
//             <X size={18} />
//           </button>
//         </motion.div>
//       )}
//     </AnimatePresence>
//   )
// }

import { motion, AnimatePresence } from "framer-motion"
import { X } from "lucide-react"
import { useEffect } from "react"

interface AlertProps {
  show: boolean
  type?: "success" | "error" | "warning" | "info"
  message: string
  onClose: () => void
  duration?: number
}

const styles = {
  success: "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400",
  error: "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-400",
  warning: "bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400",
  info: "bg-indigo-500/10 border-indigo-500/30 text-indigo-700 dark:text-indigo-400"
}

export default function Alert({
  show,
  type = "info",
  message,
  onClose,
  duration = 4000
}: AlertProps) {

  useEffect(() => {
    if (!show) return

    const timer = setTimeout(() => {
      onClose()
    }, duration)

    return () => clearTimeout(timer)
  }, [show, duration, onClose])

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: -30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          className={`flex items-center justify-between gap-4 p-4 rounded-2xl border backdrop-blur-xl shadow-lg
          ${styles[type]}
          bg-white/70 dark:bg-slate-900/70`}
        >
          <span className="text-sm font-medium">
            {message}
          </span>

          <button
            onClick={onClose}
            className="opacity-70 hover:opacity-100 transition"
          >
            <X size={18} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

