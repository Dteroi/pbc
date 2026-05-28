import React from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({ children, className, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={`rounded-lg bg-primary px-4 py-2 text-white hover:bg-blue-800 disabled:opacity-50 ${className ?? ""}`}
    >
      {children}
    </button>
  );
}
