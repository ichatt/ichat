import React from "react"
import { motion , HTMLMotionProps } from "framer-motion"

interface ButtonProps extends HTMLMotionProps<"button"> {
  isLoading?: boolean
  children: React.ReactNode;
}
export default function Button({ children, isLoading, ...props }: ButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.01, translateY: -2 }}
      whileTap={{ scale: 0.98 }}
      disabled={isLoading}
      className="relative w-full py-3.5 cursor-pointer px-4 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 
        text-white font-semibold rounded-xl shadow-lg 
        shadow-indigo-500/30 hover:shadow-indigo-500/50 
        transition-all duration-300 outline-none focus:ring-2
        focus:ring-offset-2 focus:ring-indigo-500
        dark:focus:ring-offset-[#0f172a] disabled:opacity-70 
        disabled:cursor-not-allowed overflow-hidden group sm:text-[1rem] text-[13px]"
      {...props}
    >
      {/* shine effect*/}
      <div className={`absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-[shimmer_1.5s_infinite]`}></div>
      
      <span className="relative z-10 flex items-center justify-center gap-2">
        {isLoading ? (
           <svg className="animate-spin h-5 w-5 text-white" viewBox="0 0 24 24">
             <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
             <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
           </svg>
        ) : children}
      </span>
    </motion.button>
  )
}
