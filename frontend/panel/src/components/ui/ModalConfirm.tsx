import { motion, AnimatePresence } from "framer-motion";

interface ModalConfirmProps {
  show: boolean;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ModalConfirm({
  show,
  message,
  onCancel,
  onConfirm,
}: ModalConfirmProps) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-white dark:bg-slate-800 rounded-2xl shadow-xl p-6 max-w-sm w-full border border-white/30 dark:border-slate-700"
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
          >
            <h2 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-3">
              تایید حذف
            </h2>

            <p className="text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
              {message}
            </p>

            <div className="flex justify-end gap-3">
              <button
                onClick={onCancel}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200"
              >
                انصراف
              </button>

              <button
                onClick={onConfirm}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow"
              >
                حذف
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
