import { motion, AnimatePresence } from "framer-motion";

interface ToastProps {
  show: boolean;
  type?: "success" | "error" | "info";
  message: string;
}

export default function Toast({ show, type = "info", message }: ToastProps) {
  const colors = {
    success: "bg-green-600",
    error: "bg-rose-600",
    info: "bg-slate-600",
  }[type];

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className={`fixed bottom-6 right-6 px-5 py-3 rounded-xl text-white shadow-xl ${colors} z-50`}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ duration: 0.25 }}
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
