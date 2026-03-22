import React, { useState } from "react"
import { Eye, EyeOff } from "lucide-react"

interface InputProps {
  label: string
  name: string
  type?: string
  value: string
  placeholder?: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
}

export default function Input({
  label,
  name,
  type = "text",
  value,
  placeholder,
  onChange
}: InputProps) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === "password"
  const currentType = isPassword ? (showPassword ? "text" : "password") : type

  return (
    <div className="relative w-full group">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 ml-1 transition-colors group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400">
        {label}
      </label>

      <div className="relative">
        <input
          name={name}
          type={currentType}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
          className={`w-full px-4 py-3.5 ${isPassword ? "pr-10" : ""} rounded-xl bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border border-slate-200 dark:border-slate-700/50 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 outline-none transition-all duration-300 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 dark:focus:ring-indigo-400/50 focus:bg-white dark:focus:bg-slate-800 shadow-sm`}
        />
        
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
    </div>
  )
}
