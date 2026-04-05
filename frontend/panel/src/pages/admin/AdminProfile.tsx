import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import http from "../../services/http";
import Button from "../../components/ui/Button";
import Alert from "../../components/ui/Alert";
import { useNavigate } from "react-router-dom";

const BASE_URL = import.meta.env.VITE_BASE_URL;

export default function AdminProfile() {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [alert, setAlert] = useState({
    show: false,
    message: "",
    type: "info",
  });

  const navigate = useNavigate();

  // hidden uploader reference
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await http.get("/auth/profile");
      setProfile(res.data);
      setPreviewImage(`${BASE_URL}${res.data.avatar}`);
    } catch (error) {
      setAlert({
        show: true,
        message: "خطا در دریافت اطلاعات پروفایل",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setProfile((prev: any) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // just for preview in front
      setPreviewImage(URL.createObjectURL(file));
      // save file in server for send to server
      setProfile((prev: any) => ({ ...prev, avatarFile: file }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("first_name", profile.first_name);
      formData.append("last_name", profile.last_name);
      formData.append("phone_number", profile.phone_number);
      formData.append("company", profile.company);

      // if new picture selected
      if (profile.avatarFile) {
        formData.append("avatar", profile.avatarFile);
      }

      await http.patch("/auth/profile/update", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setAlert({
        show: true,
        message: "پروفایل با موفقیت بروزرسانی شد",
        type: "success",
      });
      navigate("/admin", {
        state: { profileUpdated: true },
      });
    } catch (error) {
      setAlert({ show: true, message: "خطا در ذخیره اطلاعات", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  if (loading)
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );

  return (
    <div className="container mx-auto p-4 max-w-4xl">
      <Alert
        show={alert.show}
        type={alert.type as any}
        message={alert.message}
        onClose={() => setAlert({ ...alert, show: false })}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-[2rem] p-8 border border-white/50 dark:border-slate-700/50 shadow-2xl relative overflow-hidden"
      >
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 dark:from-indigo-600/30 dark:to-purple-600/30" />

        <form onSubmit={handleSubmit} className="relative z-10 mt-10">
          <div className="flex flex-col md:flex-row gap-10 items-start">
            {/* change avatar section */}
            <div className="flex flex-col items-center gap-4">
              <div
                className="relative group cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <img
                  src={
                    previewImage ||
                    "https://ui-avatars.com/api/?name=" + profile?.first_name
                  }
                  alt="Profile"
                  className="w-32 h-32 rounded-3xl object-cover border-4 border-white dark:border-slate-700 shadow-xl transition-transform group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-black/40 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-white text-sm font-bold">
                    تغییر تصویر
                  </span>
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageChange}
                  accept="image/*"
                  className="hidden"
                />
              </div>
              <div className="text-center">
                <h2 className="text-xl font-bold text-slate-800 dark:text-white">
                  {profile.first_name} {profile.last_name}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  @{profile.username}
                </p>
              </div>
            </div>

            {/* information form section */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
              {[
                { label: "نام", name: "first_name", type: "text" },
                { label: "نام خانوادگی", name: "last_name", type: "text" },
                { label: "شماره تماس", name: "phone_number", type: "text" },
                { label: "شرکت", name: "company", type: "text" },
                {
                  label: "ایمیل",
                  name: "email",
                  type: "email",
                  disabled: true,
                },
                {
                  label: "نام کاربری",
                  name: "username",
                  type: "text",
                  disabled: true,
                },
              ].map((field) => (
                <div key={field.name} className="flex flex-col gap-2">
                  <label className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {field.label}
                  </label>
                  <input
                    type={field.type}
                    name={field.name}
                    value={profile[field.name] || ""}
                    onChange={handleInputChange}
                    disabled={field.disabled}
                    className="w-full bg-[#f1f1f1] dark:bg-slate-800/50 border border-white/40 dark:border-slate-600 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-800 dark:text-slate-200 disabled:opacity-50 transition-all"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 flex justify-end gap-4 pt-6 border-t border-slate-200/50 dark:border-slate-700/50">
            <button
              type="button"
              onClick={() => window.history.back()}
              className="!bg-slate-200 dark:!bg-slate-700 !text-slate-700 dark:!text-slate-200 hover:!bg-slate-300 dark:hover:!bg-slate-600 p-[0.4rem] cursor-pointer rounded-[0.6rem]"
            >
              انصراف
            </button>
            <Button type="submit" disabled={saving}>
              {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
