"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <label className="flex flex-col gap-1 text-sm font-medium">
        {label}
        <input
          type={visible ? "text" : "password"}
          required
          // Only new passwords need the length rule; an old one is whatever it is.
          minLength={autoComplete === "new-password" ? 6 : undefined}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-xl border border-border bg-card px-3.5 py-2.5 pr-11 text-sm font-normal outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </label>
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute bottom-1.5 right-1.5 flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
