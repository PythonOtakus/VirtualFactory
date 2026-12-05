import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatAreaM2(areaMm2: number): string {
  const m2 = areaMm2 / 1_000_000;
  const text = m2 >= 10 ? m2.toFixed(1) : m2.toFixed(2);
  return `${text}m²`;
}

export function formatMm(value: number): string {
  return `${Math.round(value)}`;
}
