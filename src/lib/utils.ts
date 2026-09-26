import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatAreaM2(areaMm2: number): string {
  return `${(areaMm2 / 1_000_000).toFixed(2)} m²`;
}

export function formatMm(value: number): string {
  return `${Math.round(value)}`;
}
