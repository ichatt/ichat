interface Props {
  value: string;
  onChange: (v: string) => void;
}

export default function SearchInput({ value, onChange }: Props) {
  return (
    <div className="relative w-full sm:w-72">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="جستجو در گفتگوها..."
        className="w-full px-4 py-2 pr-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 
        text-sm dark:text-white text-black"
      />

      <span className="absolute right-3 top-2.5 text-slate-400">
        🔍
      </span>
    </div>
  );
}
