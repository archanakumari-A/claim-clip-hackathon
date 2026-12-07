import { useId, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "link"; size?: "sm" | "lg"; fullWidth?: boolean };
export function Button({ variant = "primary", size, fullWidth, className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`acko-btn acko-btn--${variant} ${size ? `acko-btn--${size}` : ""} ${fullWidth ? "acko-btn--full" : ""} ${className}`} {...props} />;
}

export function Card({ variant = "primary", className = "", ...props }: HTMLAttributes<HTMLDivElement> & { variant?: "primary" | "secondary" }) {
  return <div className={`acko-card acko-card--${variant} ${className}`} {...props} />;
}

export function Chip({ label, onSelect }: { label: string; onSelect: () => void }) {
  return <button type="button" className="local-chip" onClick={onSelect}>{label}</button>;
}

export function TextInput({ label, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: ReactNode }) {
  const generated = useId();
  const inputId = id ?? generated;
  return <div className="local-field"><label htmlFor={inputId}>{label}</label><input id={inputId} {...props} /></div>;
}

export function Typography({ as: Element = "p", textStyle, className = "", ...props }: HTMLAttributes<HTMLElement> & { as?: "h1" | "h2" | "p"; textStyle: string }) {
  return <Element className={`local-type local-type--${textStyle} ${className}`} {...props} />;
}
