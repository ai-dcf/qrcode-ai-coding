import type {
  Options,
  DotType,
  CornerSquareType,
  CornerDotType,
  ErrorCorrectionLevel,
  GradientType,
} from "@/lib/qr-code-styling";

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
  logoSize: number;
  dotGradientEnabled: boolean;
  dotGradientType: GradientType;
  dotGradientColor: string;
  bgColor: string;
  margin: number;
  errorCorrectionLevel: ErrorCorrectionLevel;
  version: number; // 0 = auto
}

export type PresetId = "classic" | "business" | "poster" | "fresh" | "minimal";

export interface StylePreset {
  id: PresetId;
  name: string;
  description: string;
  config: Partial<EditorConfig>;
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
  logoSize: 0.4,
  dotGradientEnabled: false,
  dotGradientType: "linear",
  dotGradientColor: "#2563eb",
  bgColor: "#ffffff",
  margin: 0,
  errorCorrectionLevel: "Q",
  version: 0,
};

export function normalizeEditorConfig(config: Partial<EditorConfig>): EditorConfig {
  return {
    ...DEFAULT_EDITOR_CONFIG,
    ...config,
    data: config.data || "",
    dotColor: config.dotColor || DEFAULT_EDITOR_CONFIG.dotColor,
    dotGradientColor: config.dotGradientColor || DEFAULT_EDITOR_CONFIG.dotGradientColor,
    dotGradientType: config.dotGradientType || DEFAULT_EDITOR_CONFIG.dotGradientType,
    dotGradientEnabled: Boolean(config.dotGradientEnabled),
    eyeCustomColor: config.eyeCustomColor || DEFAULT_EDITOR_CONFIG.eyeCustomColor,
    eyeUseCustomColor: Boolean(config.eyeUseCustomColor),
    logoSize: config.logoSize ?? DEFAULT_EDITOR_CONFIG.logoSize,
    bgColor: config.bgColor || DEFAULT_EDITOR_CONFIG.bgColor,
  };
}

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

export const QR_STYLE_PRESETS: StylePreset[] = [
  {
    id: "classic",
    name: "经典黑白",
    description: "最高识别稳定性",
    config: {
      dotColor: "#000000",
      dotGradientEnabled: false,
      eyeUseCustomColor: false,
      dotType: "square",
      eyeType: "square",
      eyeDotType: "square",
      bgColor: "#ffffff",
      margin: 0,
      logoSize: 0.4,
      errorCorrectionLevel: "Q",
    },
  },
  {
    id: "business",
    name: "蓝色商务",
    description: "适合文档和演示",
    config: {
      dotColor: "#1d4ed8",
      dotGradientEnabled: true,
      dotGradientType: "linear",
      dotGradientColor: "#0f172a",
      eyeUseCustomColor: true,
      eyeCustomColor: "#0f172a",
      dotType: "rounded",
      eyeType: "extra-rounded",
      eyeDotType: "rounded",
      bgColor: "#ffffff",
      margin: 1,
      logoSize: 0.34,
      errorCorrectionLevel: "H",
    },
  },
  {
    id: "poster",
    name: "海报醒目",
    description: "高对比品牌风",
    config: {
      dotColor: "#ef4444",
      dotGradientEnabled: true,
      dotGradientType: "radial",
      dotGradientColor: "#f97316",
      eyeUseCustomColor: true,
      eyeCustomColor: "#111827",
      dotType: "extra-rounded",
      eyeType: "extra-rounded",
      eyeDotType: "dot",
      bgColor: "#fef3c7",
      margin: 2,
      logoSize: 0.32,
      errorCorrectionLevel: "H",
    },
  },
  {
    id: "fresh",
    name: "清新绿色",
    description: "轻量活动物料",
    config: {
      dotColor: "#059669",
      dotGradientEnabled: true,
      dotGradientType: "linear",
      dotGradientColor: "#2563eb",
      eyeUseCustomColor: true,
      eyeCustomColor: "#047857",
      dotType: "dots",
      eyeType: "rounded",
      eyeDotType: "dot",
      bgColor: "#d1fae5",
      margin: 2,
      logoSize: 0.3,
      errorCorrectionLevel: "H",
    },
  },
  {
    id: "minimal",
    name: "极简灰阶",
    description: "干净克制版式",
    config: {
      dotColor: "#18181b",
      dotGradientEnabled: false,
      eyeUseCustomColor: true,
      eyeCustomColor: "#18181b",
      dotType: "classy-rounded",
      eyeType: "rounded",
      eyeDotType: "rounded",
      bgColor: "#f8fafc",
      margin: 1,
      logoSize: 0.28,
      errorCorrectionLevel: "Q",
    },
  },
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
