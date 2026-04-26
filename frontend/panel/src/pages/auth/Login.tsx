import { useState , useEffect} from "react";
import { motion } from "framer-motion";
import Input from "../../components/ui/Input";
import Button from "../../components/ui/Button";
import http from "../../services/http";
import Alert from "../../components/ui/Alert";
import { useNavigate } from "react-router-dom";

interface LoginForm {
  username: string;
  password: string;
}

// const SOCKET_BASE_URL = import.meta.env.VITE_SOCKET_BASE_URL;

// SOCKET_BASE_URL.

export default function Login() {
  const [form, setForm] = useState<LoginForm>({ username: "", password: "" });
  const [isLoading, setIsLoading] = useState(false);
  const [alert, setAlert] = useState({
    show: false,
    type: "info",
    message: "",
  });

  //if the user was login and went back to login page , he 'd go back to the chat .
  useEffect(() => {
    const token = localStorage.getItem("api_key");
    if (token) {
      navigate("/admin");
    }
  }, []);

  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setIsLoading(true);

      const res = await http.post("auth/login", {
        username: form.username,
        password: form.password,
      });

      const token = res.data.api_key;

      localStorage.setItem("api_key", token);

      setAlert({
        show: true,
        type: "success",
        message: "ورود با موفقیت انجام شد",
      });



      navigate("/admin/chats");

      console.log("login success", res.data);
    } catch (error: any) {
      console.error("login error", error.response?.data || error.message);
      setAlert({
        show: true,
        type: "error",
        message: "نام کاربری یا رمز عبور اشتباه است",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // animation setting
  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, staggerChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="w-full bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl p-8 sm:p-10 rounded-[2rem] shadow-2xl shadow-indigo-500/20 border border-white/50 dark:border-slate-700/50"
    >
      <Alert
        show={alert.show}
        type={alert.type as any}
        message={alert.message}
        duration={3000}
        onClose={() => setAlert({ ...alert, show: false })}
      />
      <motion.div variants={itemVariants} className="text-center mb-10">
        <h2 className="text-3xl font-extrabold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
          خوش آمدید
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 ">
          اطلاعات کاربری خود را وارد کنید
        </p>
      </motion.div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <motion.div variants={itemVariants}>
          <Input
            label="آدرس ایمیل"
            name="username"
            type="text"
            placeholder="name@example.com"
            value={form.username}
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
            <a
              href="#"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
            >
              رمز عبور رافراموش کردید؟
            </a>
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="pt-2">
          <Button type="submit" isLoading={isLoading}>
            ورود
          </Button>
        </motion.div>
      </form>

      <motion.div
        variants={itemVariants}
        className="mt-8 text-center text-sm text-slate-600 dark:text-slate-400"
      >
        حسابی ندارید؟{" "}
        <a
          href="#"
          className="font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
        >
          ثبت نام کنید
        </a>
      </motion.div>
    </motion.div>
  );
}
