import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** 毫转元显示（1 元 = 1000 毫） */
export function formatMilliAmount(value: number): string {
  return `¥${(value / 1000).toFixed(2)}`;
}

/** 统一图片 URL 处理：相对路径拼接域名，完整 URL 原样返回，空值返回 undefined。 */
export function resolveImageUrl(path?: string | null): string | undefined {
  if (!path) return undefined;
  if (path.startsWith("http")) return path;
  return `https://xiaoxia.ren${path}`;
}
