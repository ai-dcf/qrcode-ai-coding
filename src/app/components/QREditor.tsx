"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import QRCodeStyling from "@/lib/qr-code-styling";
import { buildQROptions } from "@/app/hooks/useQRCode";
import {
  DEFAULT_EDITOR_CONFIG,
  COLOR_SWATCHES,
  BG_COLOR_SWATCHES,
  DOT_TYPE_OPTIONS,
  EYE_TYPE_OPTIONS,
  EYE_DOT_TYPE_OPTIONS,
  EC_OPTIONS,
  VERSION_OPTIONS,
  MARGIN_OPTIONS,
  formatTimestamp,
} from "@/app/lib/qr-types";
import type { EditorConfig, ToastMessage } from "@/app/lib/qr-types";

interface QREditorProps {
  initialConfig: EditorConfig;
  onSave: (config: EditorConfig) => void;
  onClose: () => void;
  onToast: (msg: ToastMessage) => void;
}

export default function QREditor({
  initialConfig,
  onSave,
  onClose,
  onToast,
}: QREditorProps) {
  const [config, setConfig] = useState<EditorConfig>(() => ({
    ...initialConfig,
    data: initialConfig.data || "",
  }));
  const previewRef = useRef<HTMLDivElement>(null);
  const qrInstanceRef = useRef<QRCodeStyling | null>(null);
  const [contentLength, setContentLength] = useState(config.data.length);
  const [hasWarning, setHasWarning] = useState(false);

  // 初始化预览 QR
  const refreshPreview = useCallback(() => {
    const container = previewRef.current;
    if (!container) return;

    const options = buildQROptions(config, 380, 380, false);

    if (!qrInstanceRef.current) {
      qrInstanceRef.current = new QRCodeStyling(options);
      qrInstanceRef.current.append(container);
    } else {
      qrInstanceRef.current.update(options);
      qrInstanceRef.current.append(container);
    }

    // 对比度警告
    if (config.bgColor !== "transparent") {
      const dotHex = config.dotColor.replace("#", "");
      const bgHex = config.bgColor.replace("#", "");
      const dotR = parseInt(dotHex.substring(0, 2), 16);
      const dotG = parseInt(dotHex.substring(2, 4), 16);
      const dotB = parseInt(dotHex.substring(4, 6), 16);
      const bgR = parseInt(bgHex.substring(0, 2), 16);
      const bgG = parseInt(bgHex.substring(2, 4), 16);
      const bgB = parseInt(bgHex.substring(4, 6), 16);
      const luminance = (0.299 * dotR + 0.587 * dotG + 0.114 * dotB) / 255;
      const bgLuminance = (0.299 * bgR + 0.587 * bgG + 0.114 * bgB) / 255;
      const contrast = Math.abs(luminance - bgLuminance);
      setHasWarning(contrast < 0.4);
    } else {
      setHasWarning(false);
    }
  }, [config]);

  useEffect(() => {
    refreshPreview();
  }, [refreshPreview]);

  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const updateConfig = (patch: Partial<EditorConfig>) => {
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      // Logo 上传自动提升容错率到 H
      if (patch.logo && patch.logo !== prev.logo && next.errorCorrectionLevel !== "H") {
        next.errorCorrectionLevel = "H";
      }
      return next;
    });
    if (patch.data !== undefined) {
      setContentLength(patch.data.length);
    }
  };

  const handleContentChange = (value: string) => {
    if (value.length <= 2000) {
      updateConfig({ data: value });
    }
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = ["image/png", "image/jpeg", "image/jpg", "image/svg+xml"];
    if (!validTypes.includes(file.type)) {
      onToast({ text: "仅支持 PNG / JPG / JPEG / SVG 格式", type: "error" });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      onToast({ text: "Logo 图片不能超过 2MB", type: "error" });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      updateConfig({ logo: reader.result as string });
      onToast({ text: "Logo 已上传，容错率已自动提升至 H", type: "success" });
    };
    reader.onerror = () => {
      onToast({ text: "Logo 读取失败，请重试", type: "error" });
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    updateConfig({ logo: null });
    onToast({ text: "Logo 已移除", type: "info" });
  };

  const handleReset = () => {
    setConfig({
      ...DEFAULT_EDITOR_CONFIG,
      data: initialConfig.data,
    });
    setContentLength(initialConfig.data.length);
    onToast({ text: "已恢复默认样式", type: "info" });
  };

  const handleDownloadEditor = async () => {
    try {
      const exportOptions = buildQROptions(config, 1024, 1024, true);
      const exportQR = new QRCodeStyling(exportOptions);
      const timestamp = formatTimestamp();
      const contentType = /^https?:\/\//i.test(config.data.trim()) ? "url" : "text";
      const filename = `qrcode_${contentType}_${timestamp}`;

      try {
        await exportQR.download({ name: filename, extension: "png" });
      } catch {
        const blob = await exportQR.getRawData("png");
        if (blob) {
          const url = URL.createObjectURL(blob as Blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${filename}.png`;
          a.click();
          URL.revokeObjectURL(url);
        }
      }
      onToast({ text: "二维码已下载", type: "success" });
    } catch {
      onToast({ text: "下载失败，请重试", type: "error" });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 overflow-y-auto overlay-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="二维码样式编辑器"
    >
      <div className="w-full min-h-screen bg-white panel-enter">
        {/* 顶部栏 */}
        <header className="sticky top-0 z-10 bg-white border-b border-zinc-200 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <div className="flex gap-[2px]" aria-hidden="true">
                {Array.from({ length: 9 }).map((_, i) => (
                  <span
                    key={i}
                    className="block w-[3px] h-[3px] rounded-sm"
                    style={{
                      background: i < 3 ? "#000" : i < 6 ? "#2563eb" : "#94a3b8",
                    }}
                  />
                ))}
              </div>
              <h1 className="text-base font-semibold text-zinc-900">
                二维码样式编辑器
              </h1>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg hover:bg-zinc-100 transition-colors focus-ring"
              aria-label="关闭编辑器"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </header>

        <div className="max-w-7xl mx-auto p-4 sm:p-6">
          {/* 主标题 */}
          <div className="mb-8">
            <p className="text-xs font-medium tracking-widest text-zinc-400 uppercase mb-2">
              STYLE EDITOR
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-zinc-900">
              调整二维码样式并实时预览
            </h2>
            <p className="mt-3 text-zinc-500 max-w-xl">
              颜色、码点形状、码眼样式、Logo、背景、边距、容错率和版本 — 所有参数调整后即时刷新。
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            {/* 左侧配置面板 */}
            <div className="w-full lg:w-1/2 xl:w-2/5 space-y-5">
              {/* 编码内容 */}
              <div className="bg-zinc-50 rounded-xl p-5 border border-zinc-200">
                <h3 className="text-sm font-semibold text-zinc-900 mb-3">
                  编码内容
                </h3>
                <textarea
                  className="w-full h-20 px-3 py-2 text-sm border border-zinc-300 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={config.data}
                  onChange={(e) => handleContentChange(e.target.value)}
                  maxLength={2000}
                  placeholder="输入网址或文本"
                />
                <div className="flex justify-between mt-2 text-xs text-zinc-400">
                  <span>{contentLength}/2000</span>
                  <span>Ctrl + Enter 保存</span>
                </div>
              </div>

              {/* 码点设置 */}
              <div className="bg-zinc-50 rounded-xl p-5 border border-zinc-200">
                <h3 className="text-sm font-semibold text-zinc-900 mb-3">码点设置</h3>

                <div className="mb-4">
                  <label className="text-xs font-medium text-zinc-600 block mb-2">
                    码点颜色
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        className={`w-8 h-8 rounded-lg border-2 transition-all ${
                          config.dotColor === c.value
                            ? "border-blue-500 scale-110 shadow-md"
                            : "border-zinc-300 hover:border-zinc-400"
                        }`}
                        style={{ backgroundColor: c.value }}
                        onClick={() => updateConfig({ dotColor: c.value })}
                        aria-label={`码点颜色 ${c.label}`}
                        title={c.label}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="dotType"
                    className="text-xs font-medium text-zinc-600 block mb-2"
                  >
                    码点形状
                  </label>
                  <select
                    id="dotType"
                    className="w-full h-9 px-3 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={config.dotType}
                    onChange={(e) =>
                      updateConfig({ dotType: e.target.value as EditorConfig["dotType"] })
                    }
                  >
                    {DOT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 码眼设置 */}
              <div className="bg-zinc-50 rounded-xl p-5 border border-zinc-200">
                <h3 className="text-sm font-semibold text-zinc-900 mb-3">码眼设置</h3>

                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <input
                      type="checkbox"
                      id="eyeCustomColor"
                      checked={config.eyeUseCustomColor}
                      onChange={(e) =>
                        updateConfig({ eyeUseCustomColor: e.target.checked })
                      }
                      className="w-4 h-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="eyeCustomColor" className="text-xs font-medium text-zinc-600">
                      自定义码眼颜色
                    </label>
                  </div>
                  {config.eyeUseCustomColor && (
                    <div className="flex flex-wrap gap-2 ml-6">
                      {COLOR_SWATCHES.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          className={`w-7 h-7 rounded-lg border-2 transition-all ${
                            config.eyeCustomColor === c.value
                              ? "border-blue-500 scale-110 shadow-md"
                              : "border-zinc-300 hover:border-zinc-400"
                          }`}
                          style={{ backgroundColor: c.value }}
                          onClick={() => updateConfig({ eyeCustomColor: c.value })}
                          aria-label={`码眼颜色 ${c.label}`}
                          title={c.label}
                        />
                      ))}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="eyeType"
                      className="text-xs font-medium text-zinc-600 block mb-2"
                    >
                      外框样式
                    </label>
                    <select
                      id="eyeType"
                      className="w-full h-9 px-3 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={config.eyeType}
                      onChange={(e) =>
                        updateConfig({ eyeType: e.target.value as EditorConfig["eyeType"] })
                      }
                    >
                      {EYE_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="eyeDotType"
                      className="text-xs font-medium text-zinc-600 block mb-2"
                    >
                      内点样式
                    </label>
                    <select
                      id="eyeDotType"
                      className="w-full h-9 px-3 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={config.eyeDotType}
                      onChange={(e) =>
                        updateConfig({ eyeDotType: e.target.value as EditorConfig["eyeDotType"] })
                      }
                    >
                      {EYE_DOT_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Logo 上传 */}
              <div className="bg-zinc-50 rounded-xl p-5 border border-zinc-200">
                <h3 className="text-sm font-semibold text-zinc-900 mb-3">Logo 上传</h3>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg cursor-pointer hover:bg-zinc-100 transition-colors focus-ring">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12" />
                    </svg>
                    上传 Logo
                    <input
                      type="file"
                      className="hidden"
                      accept="image/png,image/jpeg,image/jpg,image/svg+xml"
                      onChange={handleLogoUpload}
                    />
                  </label>
                  {config.logo && (
                    <button
                      onClick={handleRemoveLogo}
                      className="text-xs text-red-500 hover:text-red-600 transition-colors"
                    >
                      移除 Logo
                    </button>
                  )}
                </div>
                <p className="mt-2 text-xs text-zinc-400">
                  支持 PNG / JPG / JPEG / SVG，文件大小 ≤ 2MB
                </p>
                {config.logo && (
                  <div className="mt-3 flex items-center gap-3 p-2 bg-white rounded-lg border border-zinc-200">
                    <img
                      src={config.logo}
                      alt="Logo 预览"
                      className="w-10 h-10 object-contain rounded"
                    />
                    <span className="text-xs text-zinc-500">已上传</span>
                  </div>
                )}
              </div>

              {/* 背景设置 */}
              <div className="bg-zinc-50 rounded-xl p-5 border border-zinc-200">
                <h3 className="text-sm font-semibold text-zinc-900 mb-3">背景设置</h3>
                <div className="flex flex-wrap gap-2">
                  {BG_COLOR_SWATCHES.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      className={`w-8 h-8 rounded-lg border-2 transition-all ${
                        config.bgColor === c.value
                          ? "border-blue-500 scale-110 shadow-md"
                          : "border-zinc-300 hover:border-zinc-400"
                      }`}
                      style={{
                        backgroundColor: c.value === "transparent" ? "#fff" : c.value,
                        backgroundImage:
                          c.value === "transparent"
                            ? "linear-gradient(45deg, #e5e5e5 25%, transparent 25%, transparent 75%, #e5e5e5 75%), linear-gradient(45deg, #e5e5e5 25%, transparent 25%, transparent 75%, #e5e5e5 75%)"
                            : undefined,
                        backgroundSize: c.value === "transparent" ? "8px 8px" : undefined,
                        backgroundPosition:
                          c.value === "transparent" ? "0 0, 4px 4px" : undefined,
                      }}
                      onClick={() => updateConfig({ bgColor: c.value })}
                      aria-label={`背景色 ${c.label}`}
                      title={c.label}
                    />
                  ))}
                </div>
              </div>

              {/* 高级设置 */}
              <div className="bg-zinc-50 rounded-xl p-5 border border-zinc-200">
                <h3 className="text-sm font-semibold text-zinc-900 mb-3">高级设置</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="margin"
                      className="text-xs font-medium text-zinc-600 block mb-2"
                    >
                      边距
                    </label>
                    <select
                      id="margin"
                      className="w-full h-9 px-3 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={config.margin}
                      onChange={(e) =>
                        updateConfig({ margin: Number(e.target.value) })
                      }
                    >
                      {MARGIN_OPTIONS.map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ec" className="text-xs font-medium text-zinc-600 block mb-2">
                      容错率
                    </label>
                    <select
                      id="ec"
                      className="w-full h-9 px-3 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={config.errorCorrectionLevel}
                      onChange={(e) =>
                        updateConfig({
                          errorCorrectionLevel: e.target.value as EditorConfig["errorCorrectionLevel"],
                        })
                      }
                    >
                      {EC_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="version"
                      className="text-xs font-medium text-zinc-600 block mb-2"
                    >
                      版本
                    </label>
                    <select
                      id="version"
                      className="w-full h-9 px-3 text-sm border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={config.version}
                      onChange={(e) =>
                        updateConfig({ version: Number(e.target.value) })
                      }
                    >
                      {VERSION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* 右侧预览面板 */}
            <div className="w-full lg:w-1/2 xl:w-3/5">
              <div className="lg:sticky lg:top-20 bg-white rounded-xl border border-zinc-200 p-6">
                <h3 className="text-lg font-semibold text-zinc-900 mb-1">当前预览</h3>
                <p className="text-xs text-zinc-400 mb-5">
                  修改参数后实时刷新。低对比度或 Logo 会在下方提示。
                </p>

                <div className="flex justify-center">
                  <div
                    ref={previewRef}
                    className="qr-container w-full max-w-[380px] aspect-square border border-zinc-200 rounded-xl overflow-hidden bg-zinc-50"
                  />
                </div>

                {/* 警告提示 */}
                {hasWarning && (
                  <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                    <svg
                      className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M12 9v2m0 4h.01M12 3l9.66 16.5H2.34L12 3z" />
                    </svg>
                    <span className="text-sm text-amber-700">
                      当前配色对比度较低，可能影响扫码识别
                    </span>
                  </div>
                )}

                {config.logo && config.errorCorrectionLevel !== "H" && (
                  <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                    <svg
                      className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M12 9v2m0 4h.01M12 3l9.66 16.5H2.34L12 3z" />
                    </svg>
                    <span className="text-sm text-amber-700">
                      已上传 Logo，建议使用 H 级容错率以确保扫码可靠性
                    </span>
                  </div>
                )}

                {/* 操作按钮 */}
                <div className="flex flex-wrap gap-3 mt-6">
                  <button
                    onClick={() => {
                      onSave(config);
                      onToast({ text: "样式已保存", type: "success" });
                    }}
                    className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors focus-ring"
                  >
                    保存并返回
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-5 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors focus-ring"
                  >
                    重置默认
                  </button>
                  <button
                    onClick={handleDownloadEditor}
                    className="px-5 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-colors focus-ring"
                  >
                    下载 PNG
                  </button>
                </div>

                <p className="mt-4 text-xs text-zinc-300 lg:hidden">
                  移动端预览区在上方，配置区在下方滚动。
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
