// import { useState } from "react"
// import Input from "../../components/ui/Input"

// interface LoginForm {
//   email: string
//   password: string
// }

// export default function Login() {

//   const [form, setForm] = useState<LoginForm>({
//     email: "",
//     password: ""
//   })

//   const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const { name, value } = e.target

//     setForm({
//       ...form,
//       [name]: value
//     })
//   }

//   return (
//     <div className="glass w-[380px] p-10 rounded-2xl shadow-2xl">

//       <h2 className="text-2xl font-bold text-center mb-6">
//         Login
//       </h2>

//       <div className="space-y-5">

//         <Input
//           label="Email"
//           name="email"
//           type="email"
//           placeholder="Enter your email"
//           value={form.email}
//           onChange={handleChange}
//         />

//         <Input
//           label="Password"
//           name="password"
//           type="password"
//           placeholder="Enter your password"
//           value={form.password}
//           onChange={handleChange}
//         />

//       </div>

//     </div>
//   )
// }

// pages/auth/Login.tsx
import { useState } from "react"
import { motion } from "framer-motion"
import Input from "../../components/ui/Input"
import Button from "../../components/ui/Button"

interface LoginForm {
  email: string
  password: string
}

export default function Login() {
  const [form, setForm] = useState<LoginForm>({ email: "", password: "" })
  const [isLoading, setIsLoading] = useState(false)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    // شبیه سازی درخواست به سرور
    setTimeout(() => setIsLoading(false), 2000)
  }

  // animation setting
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { 
      opacity: 1, 
      y: 0,
      transition: { duration: 0.6, staggerChildren: 0.1 }
    }
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0 }
  }

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="w-full bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl p-8 sm:p-10 rounded-[2rem] shadow-2xl shadow-indigo-500/10 border border-white/50 dark:border-slate-700/50"
    >
      <motion.div variants={itemVariants} className="text-center mb-10">
        <h2 className="text-3xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
          خوش آمدید
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          اطلاعات کاربری خود را وارد کنید
        </p>
      </motion.div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <motion.div variants={itemVariants}>
          <Input
            label="آدرس ایمیل"
            name="email"
            type="email"
            placeholder="name@example.com"
            value={form.email}
            onChange={handleChange}
          />
        </motion.div>

        <motion.div variants={itemVariants}>
          <Input
            label="رمزعبور"
            name="password"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={handleChange}
          />
          <div className="flex justify-start mt-2">
            <a href="#" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors">
              رمز عبور رافراموش کردید?
            </a>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="pt-2">
          <Button type="submit" isLoading={isLoading}>
            ورود
          </Button>
        </motion.div>
      </form>

      <motion.div variants={itemVariants} className="mt-8 text-center text-sm text-slate-600 dark:text-slate-400">
        حسابی ندارید?{" "}
        <a href="#" className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline">
          ثبت نام کنید
        </a>
      </motion.div>
    </motion.div>
  )
}

