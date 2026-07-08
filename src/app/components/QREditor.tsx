"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import QRCodeStyling from "@/lib/qr-code-styling";
import { buildQROptions } from "@/app/hooks/useQRCode";
import {
  DEFAULT_EDITOR_CONFIG,
  normalizeEditorConfig,
  COLOR_SWATCHES,
  BG_COLOR_SWATCHES,
  QR_STYLE_PRESETS,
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
  const [config, setConfig] = useState<EditorConfig>(() =>
    normalizeEditorConfig(initialConfig),
  );
  const previewRef = useRef<HTMLDivElement>(null);
  const qrInstanceRef = useRef<QRCodeStyling | null>(null);
  const [contentLength, setContentLength] = useState(config.data.length);

  const hasWarning = (() => {
    if (config.bgColor === "transparent") return false;

    const bgHex = config.bgColor.replace("#", "");
    const bgR = parseInt(bgHex.substring(0, 2), 16);
    const bgG = parseInt(bgHex.substring(2, 4), 16);
    const bgB = parseInt(bgHex.substring(4, 6), 16);
    const bgLuminance = (0.299 * bgR + 0.587 * bgG + 0.114 * bgB) / 255;
    const colors = config.dotGradientEnabled
      ? [config.dotColor, config.dotGradientColor]
      : [config.dotColor];

    return colors.some((color) => {
      const hex = color.replace("#", "");
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

      return Math.abs(luminance - bgLuminance) < 0.4;
    });
  })();

  // 初始化预览 QR
  const refreshPreview = useCallback(() => {
    const container = previewRef.current;
    if (!container) return;

    const options = buildQROptions(config, 300, 300, false);

    if (!qrInstanceRef.current) {
      qrInstanceRef.current = new QRCodeStyling(options);
      qrInstanceRef.current.append(container);
    } else {
      qrInstanceRef.current.update(options);
      qrInstanceRef.current.append(container);
    }
  }, [config]);

  useEffect(() => {
    refreshPreview();
  }, [refreshPreview]);

  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        onSave(config);
        onToast({ text: "样式已保存", type: "success" });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [config, onClose, onSave, onToast]);

  const updateConfig = (patch: Partial<EditorConfig>) => {
    setConfig((prev) => {
      const next = normalizeEditorConfig({ ...prev, ...patch });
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
    setConfig(normalizeEditorConfig({
      ...DEFAULT_EDITOR_CONFIG,
      data: initialConfig.data,
    }));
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overlay-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="二维码样式编辑器"
    >
      {/* 对话框 */}
      <div className="w-[calc(100vw-2rem)] max-w-6xl h-[calc(100vh-2rem)] max-h-[760px] min-h-[560px] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden panel-enter">
        {/* 顶部栏 */}
        <header className="flex-shrink-0 flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-zinc-200 bg-white">
          <div className="flex items-center gap-2.5">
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
            <span className="text-sm font-semibold text-zinc-900">二维码样式编辑器</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleReset}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-zinc-100 px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-200 cursor-pointer"
            >
              重置默认
            </button>
            <button
              onClick={handleDownloadEditor}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-zinc-100 px-3 text-xs font-medium text-zinc-600 transition-colors hover:bg-zinc-200 cursor-pointer"
            >
              下载 PNG
            </button>
            <button
              onClick={() => {
                onSave(config);
                onToast({ text: "样式已保存", type: "success" });
              }}
              className="inline-flex h-9 items-center justify-center rounded-lg bg-blue-600 px-4 text-xs font-medium text-white transition-colors hover:bg-blue-700 cursor-pointer"
            >
              保存并返回
            </button>
            <button
              onClick={onClose}
              className="ml-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 cursor-pointer"
              aria-label="关闭编辑器"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>
        </header>

        {/* 主体内容区 */}
        <div className="flex-1 grid grid-cols-1 overflow-hidden bg-zinc-50/60 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* 左侧栏 — 预览 + 内容 */}
          <aside className="flex min-w-0 flex-col border-b border-zinc-200 bg-white p-5 gap-5 overflow-y-auto lg:border-b-0 lg:border-r">
            {/* 二维码预览 */}
            <div className="flex-shrink-0 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
              <div
                ref={previewRef}
                className="qr-container mx-auto aspect-square w-full max-w-[300px] overflow-hidden rounded-xl border border-zinc-200 bg-white"
              />
            </div>

            {/* 编码内容 */}
            <div className="flex-shrink-0 rounded-2xl border border-zinc-200 bg-white p-4">
              <label htmlFor="editorContent" className="text-xs font-medium text-zinc-600 block mb-1.5">
                编码内容
              </label>
              <textarea
                id="editorContent"
                className="w-full h-24 px-3 py-2 text-sm leading-6 border border-zinc-200 bg-zinc-50/70 rounded-lg resize-none focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={config.data}
                onChange={(e) => handleContentChange(e.target.value)}
                maxLength={2000}
                placeholder="输入网址或文本"
              />
              <div className="flex justify-between mt-1 text-xs text-zinc-400">
                <span>{contentLength}/2000</span>
                <span>Ctrl + Enter 保存</span>
              </div>
            </div>

            {/* 警告提示 */}
            {(hasWarning || (config.logo && config.errorCorrectionLevel !== "H")) && (
              <div className="flex-shrink-0 space-y-2">
                {hasWarning && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                    <svg
                      className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M12 9v2m0 4h.01M12 3l9.66 16.5H2.34L12 3z" />
                    </svg>
                    <span className="text-xs text-amber-700">
                      当前配色对比度较低，可能影响扫码识别
                    </span>
                  </div>
                )}
                {config.logo && config.errorCorrectionLevel !== "H" && (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                    <svg
                      className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M12 9v2m0 4h.01M12 3l9.66 16.5H2.34L12 3z" />
                    </svg>
                    <span className="text-xs text-amber-700">
                      建议使用 H 级容错率以确保扫码可靠性
                    </span>
                  </div>
                )}
              </div>
            )}

          </aside>

          {/* 右侧配置区 */}
          <main className="min-w-0 overflow-y-auto p-5">
            <section className="mb-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-200/50">
              <h3 className="text-sm font-semibold text-zinc-900 mb-3">预设模板</h3>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">
                {QR_STYLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateConfig(preset.config)}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-left transition-colors hover:border-blue-300 hover:bg-blue-50 cursor-pointer"
                  >
                    <span className="block text-xs font-semibold text-zinc-900">{preset.name}</span>
                    <span className="mt-0.5 block text-[11px] text-zinc-400">{preset.description}</span>
                  </button>
                ))}
              </div>
            </section>

            <div className="grid auto-rows-fr gap-4 mb-4 md:grid-cols-2">
              {/* 码点设置 */}
              <section className="flex h-full min-h-[246px] flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-200/50">
                <h3 className="text-sm font-semibold text-zinc-900 mb-3">码点设置</h3>
                <div className="mb-3">
                  <span className="text-xs font-medium text-zinc-600 block mb-2">码点颜色</span>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        className={`w-7 h-7 rounded-md border-2 transition-all cursor-pointer ${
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
                <div className="mb-3">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label htmlFor="dotGradientEnabled" className="text-xs font-medium text-zinc-600">
                      渐变色
                    </label>
                    <input
                      id="dotGradientEnabled"
                      type="checkbox"
                      checked={config.dotGradientEnabled}
                      onChange={(e) => updateConfig({ dotGradientEnabled: e.target.checked })}
                      className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  {config.dotGradientEnabled && (
                    <div className="grid gap-2 sm:grid-cols-[112px_minmax(0,1fr)]">
                      <select
                        aria-label="渐变类型"
                        className="h-8 rounded-lg border border-zinc-300 bg-white px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={config.dotGradientType}
                        onChange={(e) =>
                          updateConfig({
                            dotGradientType: e.target.value as EditorConfig["dotGradientType"],
                          })
                        }
                      >
                        <option value="linear">线性</option>
                        <option value="radial">径向</option>
                      </select>
                      <div className="flex flex-wrap gap-1.5">
                        {COLOR_SWATCHES.map((c) => (
                          <button
                            key={c.value}
                            type="button"
                            className={`w-7 h-7 rounded-md border-2 transition-all cursor-pointer ${
                              config.dotGradientColor === c.value
                                ? "border-blue-500 scale-110 shadow-md"
                                : "border-zinc-300 hover:border-zinc-400"
                            }`}
                            style={{ backgroundColor: c.value }}
                            onClick={() => updateConfig({ dotGradientColor: c.value })}
                            aria-label={`渐变结束色 ${c.label}`}
                            title={`渐变结束色：${c.label}`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div>
                  <label htmlFor="dotType" className="text-xs font-medium text-zinc-600 block mb-1.5">
                    码点形状
                  </label>
                  <select
                    id="dotType"
                    className="w-full h-8 px-2.5 text-xs border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              </section>

              {/* 码眼设置 */}
              <section className="flex h-full min-h-[246px] flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-200/50">
                <h3 className="text-sm font-semibold text-zinc-900 mb-3">码眼设置</h3>
                <div className="mb-3">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-medium text-zinc-600">码眼颜色</span>
                    {!config.eyeUseCustomColor && (
                      <span className="text-[11px] text-zinc-400">跟随码点</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {COLOR_SWATCHES.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        className={`w-7 h-7 rounded-md border-2 transition-all cursor-pointer ${
                          config.eyeUseCustomColor && config.eyeCustomColor === c.value
                            ? "border-blue-500 scale-110 shadow-md"
                            : "border-zinc-300 hover:border-zinc-400"
                        }`}
                        style={{ backgroundColor: c.value }}
                        onClick={() =>
                          updateConfig({
                            eyeUseCustomColor: true,
                            eyeCustomColor: c.value,
                          })
                        }
                        aria-label={`码眼颜色 ${c.label}`}
                        title={c.label}
                      />
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="eyeType" className="text-xs font-medium text-zinc-600 block mb-1.5">
                      外框样式
                    </label>
                    <select
                      id="eyeType"
                      className="w-full h-8 px-2.5 text-xs border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    <label htmlFor="eyeDotType" className="text-xs font-medium text-zinc-600 block mb-1.5">
                      内点样式
                    </label>
                    <select
                      id="eyeDotType"
                      className="w-full h-8 px-2.5 text-xs border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              </section>

              {/* Logo 上传 */}
              <section className="flex h-full min-h-[176px] flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-200/50">
                <h3 className="text-sm font-semibold text-zinc-900 mb-3">Logo 上传</h3>
                <div className="flex items-center gap-2 mb-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-lg cursor-pointer hover:bg-zinc-100 transition-colors">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
                      className="text-xs text-red-500 hover:text-red-600 transition-colors cursor-pointer"
                    >
                      移除
                    </button>
                  )}
                </div>
                <p className="text-xs text-zinc-400 mb-2">支持 PNG / JPG / SVG，≤ 2MB</p>
                <div className="mb-3">
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="logoSize" className="text-xs font-medium text-zinc-600">
                      Logo 尺寸
                    </label>
                    <span className="text-xs text-zinc-400">{Math.round(config.logoSize * 100)}%</span>
                  </div>
                  <input
                    id="logoSize"
                    type="range"
                    min="0.18"
                    max="0.45"
                    step="0.01"
                    value={config.logoSize}
                    onChange={(e) => updateConfig({ logoSize: Number(e.target.value) })}
                    className="w-full accent-blue-600"
                  />
                </div>
                {config.logo && (
                  <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-zinc-200">
                    <img
                      src={config.logo}
                      alt="Logo 预览"
                      className="w-8 h-8 object-contain rounded"
                    />
                    <span className="text-xs text-zinc-500">已上传</span>
                  </div>
                )}
              </section>

              {/* 背景设置 */}
              <section className="flex h-full min-h-[142px] flex-col rounded-xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-200/50">
                <h3 className="text-sm font-semibold text-zinc-900 mb-3">背景设置</h3>
                <div className="flex flex-wrap gap-1.5">
                  {BG_COLOR_SWATCHES.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      className={`w-7 h-7 rounded-md border-2 transition-all cursor-pointer ${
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
                        backgroundPosition: c.value === "transparent" ? "0 0, 4px 4px" : undefined,
                      }}
                      onClick={() => updateConfig({ bgColor: c.value })}
                      aria-label={`背景色 ${c.label}`}
                      title={c.label}
                    />
                  ))}
                </div>
              </section>
            </div>

            {/* 高级设置 — 全宽 */}
            <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-200/50">
              <h3 className="text-sm font-semibold text-zinc-900 mb-3">高级设置</h3>
              <div className="grid max-w-4xl gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="margin" className="text-xs font-medium text-zinc-600 block mb-1.5">
                    边距
                  </label>
                  <select
                    id="margin"
                    className="w-full h-8 px-2.5 text-xs border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={config.margin}
                    onChange={(e) => updateConfig({ margin: Number(e.target.value) })}
                  >
                    {MARGIN_OPTIONS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="ec" className="text-xs font-medium text-zinc-600 block mb-1.5">
                    容错率
                  </label>
                  <select
                    id="ec"
                    className="w-full h-8 px-2.5 text-xs border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                  <label htmlFor="version" className="text-xs font-medium text-zinc-600 block mb-1.5">
                    版本
                  </label>
                  <select
                    id="version"
                    className="w-full h-8 px-2.5 text-xs border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={config.version}
                    onChange={(e) => updateConfig({ version: Number(e.target.value) })}
                  >
                    {VERSION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
