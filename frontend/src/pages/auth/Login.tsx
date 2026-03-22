import { useState } from "react";

interface LoginForm {
  email: string;
  password: string;
}

export default function Login() {

  const [form, setForm] = useState<LoginForm>({
    email: "",
    password: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setForm({
      ...form,
      [name]: value,
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 dark:from-gray-900 dark:via-gray-800 dark:to-black">
      <div className="glass w-[380px] p-10 rounded-2xl shadow-2xl text-white">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">Chat Login</h2>
        </div>

        <form className="space-y-4">
          <input
            name="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            className="w-full p-3 rounded-lg bg-white/20 placeholder-white outline-none focus:ring-2 focus:ring-indigo-400"
          />

          <input
            type="password"
            name="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            className="w-full p-3 rounded-lg bg-white/20 placeholder-white outline-none focus:ring-2 focus:ring-indigo-400"
          />

          <button className="w-full p-3 rounded-lg bg-indigo-500 hover:bg-indigo-600 transition font-semibold">
            Login
          </button>
        </form>
      </div>
    </div>
  );
}
