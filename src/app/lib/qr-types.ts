import type { Options, DotType, CornerSquareType, CornerDotType, ErrorCorrectionLevel } from "@/lib/qr-code-styling";

/** 输入内容类型 */
export type ContentType = "url" | "text";

/** 编辑器配置状态 */
export interface EditorConfig {
  data: string;
  dotColor: string;
  dotType: DotType;
  eyeColor: string;
  eyeCustomColor: string;
  eyeUseCustomColor: boolean;
  eyeType: CornerSquareType;
  eyeDotType: CornerDotType;
  logo: string | null;
  bgColor: string;
  margin: number;
  errorCorrectionLevel: ErrorCorrectionLevel;
  version: number; // 0 = auto
}

/** Toast 消息类型 */
export type ToastType = "success" | "error" | "warning" | "info";

export interface ToastMessage {
  text: string;
  type: ToastType;
}

/** 默认 QR 码选项 */
export const DEFAULT_QR_OPTIONS: Options = {
  width: 256,
  height: 256,
  type: "svg",
  data: "",
  margin: 0,
  qrOptions: {
    typeNumber: 0,
    errorCorrectionLevel: "Q",
  },
  dotsOptions: {
    type: "square",
    color: "#000000",
  },
  cornersSquareOptions: {
    type: "square",
    color: "#000000",
  },
  cornersDotOptions: {
    type: "square",
    color: "#000000",
  },
  backgroundOptions: {
    color: "#ffffff",
  },
  imageOptions: {
    hideBackgroundDots: true,
    imageSize: 0.4,
    margin: 8,
    crossOrigin: "anonymous",
    saveAsBlob: true,
  },
};

/** 默认编辑器配置 */
export const DEFAULT_EDITOR_CONFIG: EditorConfig = {
  data: "",
  dotColor: "#000000",
  dotType: "square",
  eyeColor: "#000000",
  eyeCustomColor: "#000000",
  eyeUseCustomColor: false,
  eyeType: "square",
  eyeDotType: "square",
  logo: null,
  bgColor: "#ffffff",
  margin: 0,
  errorCorrectionLevel: "Q",
  version: 0,
};

/** 判断输入内容类型 */
export function detectContentType(input: string): ContentType {
  const trimmed = input.trim();
  if (!trimmed) return "url";
  // 检测 URL 模式
  if (/^https?:\/\//i.test(trimmed)) return "url";
  if (/^[a-zA-Z0-9][-a-zA-Z0-9]*(\.[a-zA-Z0-9][-a-zA-Z0-9]*)+\//.test(trimmed)) return "url";
  if (/^[a-zA-Z0-9][-a-zA-Z0-9]*\.[a-zA-Z]{2,}(\/|$)/.test(trimmed)) return "url";
  return "text";
}

/** 格式化时间戳为文件名 */
export function formatTimestamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const h = String(now.getHours()).padStart(2, "0");
  const min = String(now.getMinutes()).padStart(2, "0");
  const s = String(now.getSeconds()).padStart(2, "0");
  return `${y}${m}${d}_${h}${min}${s}`;
}

/** 预定义色板 */
export const COLOR_SWATCHES = [
  { value: "#000000", label: "黑色" },
  { value: "#2563eb", label: "蓝色" },
  { value: "#10b981", label: "绿色" },
  { value: "#f97316", label: "橙色" },
  { value: "#ef4444", label: "红色" },
  { value: "#8b5cf6", label: "紫色" },
  { value: "#ec4899", label: "粉色" },
  { value: "#78716c", label: "暖灰" },
];

export const BG_COLOR_SWATCHES = [
  { value: "#ffffff", label: "白色" },
  { value: "#f8fafc", label: "浅灰" },
  { value: "#fef3c7", label: "暖黄" },
  { value: "#dbeafe", label: "浅蓝" },
  { value: "#d1fae5", label: "浅绿" },
  { value: "transparent", label: "透明" },
];

/** 码点形状选项 */
export const DOT_TYPE_OPTIONS: { value: DotType; label: string }[] = [
  { value: "square", label: "方形" },
  { value: "rounded", label: "圆角" },
  { value: "dots", label: "圆点" },
  { value: "classy", label: "Classy" },
  { value: "classy-rounded", label: "Classy 圆角" },
  { value: "extra-rounded", label: "超圆角" },
];

/** 码眼样式选项 */
export const EYE_TYPE_OPTIONS: { value: CornerSquareType; label: string }[] = [
  { value: "square", label: "方形" },
  { value: "dot", label: "点状" },
  { value: "rounded", label: "圆角" },
  { value: "extra-rounded", label: "超圆角" },
  { value: "dots", label: "圆点群" },
  { value: "classy", label: "Classy" },
  { value: "classy-rounded", label: "Classy 圆角" },
];

/** 码眼内点样式选项 */
export const EYE_DOT_TYPE_OPTIONS: { value: CornerDotType; label: string }[] = [
  { value: "square", label: "方形" },
  { value: "dot", label: "点状" },
  { value: "rounded", label: "圆角" },
  { value: "extra-rounded", label: "超圆角" },
  { value: "dots", label: "圆点群" },
  { value: "classy", label: "Classy" },
  { value: "classy-rounded", label: "Classy 圆角" },
];

/** 容错率选项 */
export const EC_OPTIONS: { value: ErrorCorrectionLevel; label: string }[] = [
  { value: "L", label: "L (7%)" },
  { value: "M", label: "M (15%)" },
  { value: "Q", label: "Q (25%)" },
  { value: "H", label: "H (30%)" },
];

/** 版本选项 */
export const VERSION_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "自动" },
  { value: 8, label: "8" },
  { value: 16, label: "16" },
  { value: 24, label: "24" },
  { value: 32, label: "32" },
  { value: 40, label: "40" },
];

/** 边距选项 */
export const MARGIN_OPTIONS = [0, 1, 2, 3, 4];
