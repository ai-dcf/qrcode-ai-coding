"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import QRCodeStyling from "@/lib/qr-code-styling";
import { buildQROptions } from "@/app/hooks/useQRCode";
import QREditor from "@/app/components/QREditor";
import {
  DEFAULT_EDITOR_CONFIG,
  detectContentType,
  formatTimestamp,
} from "@/app/lib/qr-types";
import type { ContentType, EditorConfig, ToastMessage } from "@/app/lib/qr-types";

export default function Home() {
  const [content, setContent] = useState("");
  const [contentType, setContentType] = useState<ContentType>("url");
  const [isGenerated, setIsGenerated] = useState(false);
  const [isManualMode, setIsManualMode] = useState(false);
  const [editorConfig, setEditorConfig] = useState<EditorConfig>(DEFAULT_EDITOR_CONFIG);
  const [showEditor, setShowEditor] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const qrInstanceRef = useRef<QRCodeStyling | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 自动识别内容类型
  useEffect(() => {
    if (!isManualMode && content.trim()) {
      setContentType(detectContentType(content));
    }
  }, [content, isManualMode]);

  // 自动聚焦
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Toast 自动消失
  const showToast = useCallback((msg: ToastMessage) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  }, []);

  // 生成二维码
  const handleGenerate = useCallback(() => {
    const trimmed = content.trim();
    if (!trimmed) return;

    // 超过 2000 字符直接拒绝
    if (trimmed.length > 2000) {
      showToast({ text: "内容过长，最多支持 2000 个字符", type: "error" });
      return;
    }

    const config: EditorConfig = {
      ...DEFAULT_EDITOR_CONFIG,
      data: trimmed,
    };

    setEditorConfig(config);

    const container = previewRef.current;
    if (!container) return;

    const options = buildQROptions(config, 256, 256, false);

    try {
      if (!qrInstanceRef.current) {
        qrInstanceRef.current = new QRCodeStyling(options);
        qrInstanceRef.current.append(container);
      } else {
        qrInstanceRef.current.update(options);
        qrInstanceRef.current.append(container);
      }
      setIsGenerated(true);
    } catch {
      showToast({ text: "二维码生成失败，请检查内容后重试", type: "error" });
    }
  }, [content, showToast]);

  // 键盘快捷键
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        handleGenerate();
      }
    },
    [handleGenerate],
  );

  // 切换模式
  const handleModeSwitch = (mode: ContentType) => {
    setContentType(mode);
    setIsManualMode(true);
  };

  // 下载
  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const exportOptions = buildQROptions(editorConfig, 1024, 1024, true);
      const exportQR = new QRCodeStyling(exportOptions);
      const timestamp = formatTimestamp();
      const filename = `qrcode_${contentType}_${timestamp}`;

      try {
        await exportQR.download({ name: filename, extension: "png" });
      } catch {
        // 降级处理
        const blob = await exportQR.getRawData("png");
        if (blob) {
          const url = URL.createObjectURL(blob as Blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `${filename}.png`;
          a.click();
          URL.revokeObjectURL(url);
        } else {
          throw new Error("getRawData returned null");
        }
      }
      showToast({ text: "二维码已下载", type: "success" });
    } catch {
      showToast({ text: "下载失败，浏览器可能阻止了自动下载，请重试", type: "error" });
    } finally {
      setIsDownloading(false);
    }
  };

  // 编辑器保存
  const handleEditorSave = (config: EditorConfig) => {
    setEditorConfig(config);
    setShowEditor(false);

    // 更新主页面预览
    const container = previewRef.current;
    if (!container) return;
    const options = buildQROptions(config, 256, 256, false);
    if (qrInstanceRef.current) {
      qrInstanceRef.current.update(options);
      qrInstanceRef.current.append(container);
    }
  };

  // 内容预览（最多 30 字符）
  const contentPreview =
    content.length > 30 ? content.substring(0, 30) + "..." : content;

  return (
    <>
      {/* 顶部导航 */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-zinc-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <a className="flex items-center gap-2.5" href="#" aria-label="二维码生成器首页">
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
            <span className="text-sm font-semibold text-zinc-900">二维码生成器</span>
          </a>

          <nav className="hidden sm:flex items-center gap-6" aria-label="主导航">
            <a href="#how" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors">
              使用说明
            </a>
            <a href="#scope" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors">
              功能范围
            </a>
            <a href="#faq" className="text-sm text-zinc-500 hover:text-zinc-900 transition-colors">
              常见问题
            </a>
          </nav>

          <a
            href="#generator"
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors focus-ring"
          >
            开始生成
          </a>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero / 生成器区域 */}
        <section id="generator" className="py-12 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col lg:flex-row gap-8 lg:gap-12">
              {/* 左侧输入区 */}
              <div className="flex-1">
                <p className="text-xs font-medium tracking-widest text-zinc-400 uppercase mb-2">
                  STATIC QR · NO LOGIN
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-zinc-900 tracking-tight">
                  免费在线二维码生成器
                </h1>
                <p className="mt-4 text-base text-zinc-500 max-w-lg">
                  输入网址或文本，立即生成可下载的静态二维码。适合门店海报、PPT、社媒配图和办公分享。
                </p>

                {/* 输入面板 */}
                <div className="mt-8 p-5 bg-zinc-50 rounded-2xl border border-zinc-200">
                  {/* 模式切换 */}
                  <div
                    className="inline-flex rounded-lg border border-zinc-300 p-0.5 bg-zinc-100"
                    role="group"
                    aria-label="输入类型"
                  >
                    <button
                      type="button"
                      className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                        contentType === "url"
                          ? "bg-white text-zinc-900 shadow-sm"
                          : "text-zinc-500 hover:text-zinc-700"
                      }`}
                      onClick={() => handleModeSwitch("url")}
                      aria-pressed={contentType === "url"}
                    >
                      网址
                    </button>
                    <button
                      type="button"
                      className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${
                        contentType === "text"
                          ? "bg-white text-zinc-900 shadow-sm"
                          : "text-zinc-500 hover:text-zinc-700"
                      }`}
                      onClick={() => handleModeSwitch("text")}
                      aria-pressed={contentType === "text"}
                    >
                      文本
                    </button>
                  </div>

                  {/* 输入框 */}
                  <div className="mt-4">
                    <div className="flex justify-between items-center mb-1.5">
                      <label htmlFor="qrContent" className="text-xs font-medium text-zinc-600">
                        编码内容
                      </label>
                      <span className="text-xs text-zinc-400">
                        {content.length}/2000
                      </span>
                    </div>
                    <textarea
                      ref={textareaRef}
                      id="qrContent"
                      className="w-full h-28 px-4 py-3 text-sm border border-zinc-300 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
                      value={content}
                      onChange={(e) => {
                        if (e.target.value.length <= 2000) {
                          setContent(e.target.value);
                        }
                      }}
                      onKeyDown={handleKeyDown}
                      maxLength={2000}
                      placeholder="例如：https://www.example.com 或需要分享的一段文字"
                    />
                    <p className="mt-1.5 text-xs text-zinc-400">
                      支持自动识别网址或文本。按 Ctrl/Cmd + Enter 可直接生成。
                    </p>
                  </div>

                  {/* 生成按钮 */}
                  <div className="mt-4 flex items-center gap-4">
                    <button
                      type="button"
                      className={`inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white rounded-lg transition-all focus-ring ${
                        content.trim()
                          ? "bg-blue-600 hover:bg-blue-700 active:scale-[0.98]"
                          : "btn-disabled bg-blue-400"
                      }`}
                      disabled={!content.trim()}
                      onClick={handleGenerate}
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="3" y="3" width="7" height="7" rx="1" />
                        <rect x="14" y="3" width="7" height="7" rx="1" />
                        <rect x="3" y="14" width="7" height="7" rx="1" />
                        <rect x="14" y="14" width="7" height="7" rx="1" />
                      </svg>
                      生成二维码
                    </button>
                    <span className="text-xs text-zinc-400">
                      本地生成，不需要登录，也不会保存历史记录。
                    </span>
                  </div>
                </div>
              </div>

              {/* 右侧结果区 */}
              <div className="flex-1 lg:max-w-md">
                <div className="p-6 bg-white rounded-2xl border border-zinc-200 lg:sticky lg:top-24">
                  {/* 预览容器 — 始终渲染，确保 ref 可用 */}
                  <div
                    ref={previewRef}
                    className={`qr-container w-full max-w-[256px] mx-auto aspect-square border border-zinc-200 rounded-xl overflow-hidden bg-zinc-50 ${isGenerated ? "" : "hidden"}`}
                  />

                  {!isGenerated ? (
                    /* 空状态 */
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <div className="mb-5" aria-hidden="true">
                        <div className="grid grid-cols-5 gap-1.5 opacity-20">
                          {Array.from({ length: 25 }).map((_, i) => {
                            // 使用确定性模式避免 SSR hydration 不匹配
                            const isDark = [0, 3, 4, 7, 12, 13, 14, 17, 18, 22, 24].includes(i);
                            return (
                              <div
                                key={i}
                                className="w-3 h-3 rounded-sm"
                                style={{ background: isDark ? "#000" : "transparent" }}
                              />
                            );
                          })}
                        </div>
                      </div>
                      <h2 className="text-xl font-semibold text-zinc-400">
                        等待生成
                      </h2>
                      <p className="mt-2 text-sm text-zinc-400 max-w-xs">
                        在左侧输入内容，点击生成即可获得二维码。
                      </p>
                    </div>
                  ) : (
                    /* 已生成状态 */
                    <>
                      {/* 内容类型与预览 */}
                      <div className="flex items-center gap-2 mt-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full ${
                            contentType === "url"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-green-50 text-green-700"
                          }`}
                        >
                          {contentType === "url" ? (
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
                              <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
                            </svg>
                          ) : (
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M4 7V4h16v3M9 21h6M12 17v4M8 4v3h8V4" />
                            </svg>
                          )}
                          {contentType === "url" ? "网址" : "文本"}
                        </span>
                        <span className="text-sm text-zinc-500 truncate">
                          {contentPreview}
                        </span>
                      </div>

                      {/* 操作按钮 */}
                      <div className="flex items-center gap-3 mt-5">
                        <button
                          onClick={handleDownload}
                          disabled={isDownloading}
                          className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white rounded-lg transition-all focus-ring ${
                            isDownloading
                              ? "bg-blue-400 cursor-wait"
                              : "bg-blue-600 hover:bg-blue-700 active:scale-[0.98]"
                          }`}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
                          </svg>
                          {isDownloading ? "下载中..." : "下载 PNG"}
                        </button>
                        <button
                          onClick={() => setShowEditor(true)}
                          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-lg hover:bg-zinc-200 transition-all focus-ring active:scale-[0.98]"
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M12 20h9M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4L16.5 3.5z" />
                          </svg>
                          美化二维码
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 使用说明 */}
        <section id="how" className="py-16 sm:py-20 bg-zinc-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-medium tracking-widest text-zinc-400 uppercase mb-2">
                  FLOW
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900">
                  最短路径完成出码
                </h2>
              </div>
              <p className="text-sm text-zinc-500 max-w-md">
                MVP 聚焦网址/文本生成、基础美化和下载，不引入账号体系与后端生成依赖。
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  title: "输入网址或文本",
                  desc: "系统自动识别内容类型，也可以手动切换 Tab。",
                },
                {
                  step: "02",
                  title: "生成并确认预览",
                  desc: "常规内容在 500ms 内进入结果态，展示内容类型与 30 字预览。",
                },
                {
                  step: "03",
                  title: "下载或进入美化",
                  desc: "可直接下载，也可调整码点、码眼、背景、Logo 与容错率。",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="p-5 bg-white rounded-xl border border-zinc-200 flex gap-4"
                >
                  <span className="flex-shrink-0 text-2xl font-bold text-zinc-200">
                    {item.step}
                  </span>
                  <div>
                    <h3 className="font-semibold text-zinc-900">{item.title}</h3>
                    <p className="mt-1 text-sm text-zinc-500">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 功能范围 */}
        <section id="scope" className="py-16 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="mb-10">
              <p className="text-xs font-medium tracking-widest text-zinc-400 uppercase mb-2">
                MVP SCOPE
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900">
                只做低风险、可落地的二维码能力
              </h2>
            </div>

            <div className="grid sm:grid-cols-3 gap-6">
              {[
                {
                  icon: (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM15 15h5v5h-5z" />
                    </svg>
                  ),
                  title: "静态二维码",
                  desc: "优先支持网址与文本，生成后仅保留当前结果，不做历史记录。",
                },
                {
                  icon: (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <path d="M4 20h16M7 16l9-9 2 2-9 9H7z" />
                    </svg>
                  ),
                  title: "基础样式美化",
                  desc: "开放颜色、形状、码眼、背景、边距与容错率等可控参数。",
                },
                {
                  icon: (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                      <path d="M5 6h14v12H5z" />
                      <path d="m8 15 3-3 2 2 3-4 2 5" />
                    </svg>
                  ),
                  title: "Logo 上传",
                  desc: "支持本地图片上传，超过 2MB 或格式不符时给出明确提示。",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="p-5 bg-zinc-50 rounded-xl border border-zinc-200"
                >
                  <div className="w-9 h-9 flex items-center justify-center text-blue-600 mb-3">
                    {item.icon}
                  </div>
                  <h3 className="font-semibold text-zinc-900">{item.title}</h3>
                  <p className="mt-1.5 text-sm text-zinc-500">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 常见问题 */}
        <section id="faq" className="py-16 sm:py-20 bg-zinc-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="mb-10">
              <p className="text-xs font-medium tracking-widest text-zinc-400 uppercase mb-2">
                FAQ
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-zinc-900">
                上线前必须说清楚的限制
              </h2>
            </div>

            <div className="grid sm:grid-cols-3 gap-6">
              {[
                {
                  label: "免",
                  title: "是否需要登录？",
                  desc: "不需要。MVP 不包含用户系统、活码、批量生成和历史记录。",
                },
                {
                  label: "扫",
                  title: "美化会影响扫码吗？",
                  desc: "可能会。低对比度、Logo 和低容错率会触发风险提示，扫码可用性优先于视觉效果。",
                },
                {
                  label: "图",
                  title: "下载什么格式？",
                  desc: "默认 PNG，1024x1024 分辨率。源文件为 SVG 渲染，确保输出清晰。",
                },
              ].map((item, i) => (
                <div
                  key={i}
                  className="p-5 bg-white rounded-xl border border-zinc-200 flex gap-4"
                >
                  <span className="flex-shrink-0 w-10 h-10 flex items-center justify-center text-lg font-bold bg-blue-50 text-blue-600 rounded-lg">
                    {item.label}
                  </span>
                  <div>
                    <h3 className="font-semibold text-zinc-900">{item.title}</h3>
                    <p className="mt-1 text-sm text-zinc-500">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* 页脚 */}
      <footer className="py-8 border-t border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span className="text-sm text-zinc-400">© 2026 二维码生成器</span>
          <span className="text-sm text-zinc-400">
            使用说明 · 常见问题 · 联系我们
          </span>
        </div>
      </footer>

      {/* 样式编辑器弹框 */}
      {showEditor && (
        <QREditor
          initialConfig={{ ...editorConfig, data: content }}
          onSave={handleEditorSave}
          onClose={() => setShowEditor(false)}
          onToast={showToast}
        />
      )}

      {/* Toast 通知 */}
      {toast && (
        <div
          className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] px-5 py-3 rounded-xl shadow-lg text-sm font-medium toast-enter ${
            toast.type === "success"
              ? "bg-zinc-900 text-white"
              : toast.type === "error"
                ? "bg-red-600 text-white"
                : toast.type === "warning"
                  ? "bg-amber-500 text-white"
                  : "bg-zinc-800 text-white"
          }`}
          role="status"
          aria-live="polite"
        >
          {toast.text}
        </div>
      )}
    </>
  );
}
