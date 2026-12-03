import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const Card: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className, children, ...props }) => (
  <div
    className={cn("bg-white border border-slate-200 rounded-xl shadow-[0_1px_2px_rgba(15,23,42,0.04)]", className)}
    {...props}
  >
    {children}
  </div>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "accent" | "danger" | "ghost";
    size?: "sm" | "md";
  }
> = ({ className, variant = "primary", size = "md", children, ...props }) => {
  const variants = {
    primary: "bg-[#0F2942] text-white hover:bg-[#1E3A8A] disabled:opacity-50",
    secondary: "bg-white text-slate-800 border border-slate-300 hover:bg-slate-50 disabled:opacity-50",
    accent: "bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-50",
    danger: "bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-50",
    ghost: "bg-transparent text-slate-700 hover:bg-slate-100 disabled:opacity-50",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs",
    md: "px-4 py-2 text-sm",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 font-semibold rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export const SectionHeader: React.FC<{
  kicker?: string;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}> = ({ kicker, title, subtitle, right }) => (
  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-4 mb-6">
    <div>
      {kicker && (
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#B45309] mb-1">{kicker}</p>
      )}
      <h2 className="text-2xl font-bold tracking-tight text-[#0F2942]">{title}</h2>
      {subtitle && <p className="text-sm text-slate-600 mt-1 max-w-2xl">{subtitle}</p>}
    </div>
    {right && <div className="shrink-0 flex items-center gap-2">{right}</div>}
  </div>
);

export const AuthGateNotice: React.FC<{
  title: string;
  description: string;
  onSignIn: () => void;
}> = ({ title, description, onSignIn }) => (
  <Card className="p-8 max-w-xl mx-auto text-center">
    <p className="text-xs font-bold uppercase tracking-widest text-[#B45309] mb-2">Citizen Session Required</p>
    <h3 className="text-xl font-bold text-[#0F2942]">{title}</h3>
    <p className="text-sm text-slate-600 mt-2 mb-6">{description}</p>
    <Button onClick={onSignIn}>Sign In / Choose Demo Account</Button>
  </Card>
);
