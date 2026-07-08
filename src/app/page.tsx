"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import QRCodeStyling from "@/lib/qr-code-styling";
import { buildQROptions } from "@/app/hooks/useQRCode";
import QREditor from "@/app/components/QREditor";
import {
  DEFAULT_EDITOR_CONFIG,
  formatTimestamp,
} from "@/app/lib/qr-types";
import type { EditorConfig, ToastMessage } from "@/app/lib/qr-types";

export default function Home() {
  const [content, setContent] = useState("");
  const [editorConfig, setEditorConfig] = useState<EditorConfig>(DEFAULT_EDITOR_CONFIG);
  const [showEditor, setShowEditor] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const previewRef = useRef<HTMLDivElement>(null);
  const qrInstanceRef = useRef<QRCodeStyling | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevContentRef = useRef<string>("");
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  // 实时生成二维码（debounce 300ms）
  useEffect(() => {
    if (content === prevContentRef.current) return;
    prevContentRef.current = content;

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    debounceTimerRef.current = setTimeout(() => {
      const container = previewRef.current;
      if (!container) return;

      const trimmed = content.trim();

      // 清空状态：清除 QR 容器
      if (!trimmed) {
        container.innerHTML = "";
        return;
      }

      // 超过 2000 字符不生成
      if (trimmed.length > 2000) {
        showToast({ text: "内容过长，最多支持 2000 个字符", type: "error" });
        return;
      }

      const config: EditorConfig = {
        ...DEFAULT_EDITOR_CONFIG,
        data: trimmed,
      };
      setEditorConfig(config);

      const options = buildQROptions(config, 280, 280, false);

      try {
        if (!qrInstanceRef.current) {
          qrInstanceRef.current = new QRCodeStyling(options);
        } else {
          qrInstanceRef.current.update(options);
        }
        qrInstanceRef.current.append(container);
      } catch {
        showToast({ text: "二维码生成失败，请检查内容后重试", type: "error" });
      }
    }, 300);

    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, [content, showToast]);

  // 键盘快捷键
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      // 聚焦到美化按钮或直接打开编辑器
      setShowEditor(true);
    }
  }, []);

  // 清空内容
  const handleClear = () => {
    setContent("");
    prevContentRef.current = "";
    textareaRef.current?.focus();
  };

  // 下载
  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const exportOptions = buildQROptions(editorConfig, 1024, 1024, true);
      const exportQR = new QRCodeStyling(exportOptions);
      const timestamp = formatTimestamp();
      const filename = `qrcode_${timestamp}`;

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

    const container = previewRef.current;
    if (!container) return;

    // 同步首页内容
    if (config.data !== content) {
      setContent(config.data);
      prevContentRef.current = config.data;
    }

    const options = buildQROptions(config, 280, 280, false);
    if (qrInstanceRef.current) {
      qrInstanceRef.current.update(options);
      qrInstanceRef.current.append(container);
    }
  };

  const hasContent = content.trim().length > 0;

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
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
          >
            开始生成
          </a>
        </div>
      </header>

      <main className="flex-1 bg-white">
        {/* 生成器区域 */}
        <section id="generator" className="min-h-[calc(100svh-3.5rem)] flex items-center py-8 sm:py-10 lg:py-12">
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-6">
            {/* 标题 */}
            <div className="text-center mb-8 sm:mb-9">
              <p className="text-xs font-medium tracking-widest text-zinc-400 uppercase mb-2">
                STATIC QR · NO LOGIN
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-zinc-900 tracking-tight">
                免费在线二维码生成器
              </h1>
              <p className="mt-3 text-base text-zinc-500 max-w-2xl mx-auto leading-7">
                输入网址或文本，实时生成可下载的二维码。适合门店海报、PPT、社媒配图和办公分享。
              </p>
            </div>

            {/* 双区对称布局 */}
            <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-5 lg:gap-6 items-stretch max-w-5xl mx-auto">
              {/* 左侧：输入区 */}
              <div className="w-full rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-200/70 sm:p-5 lg:min-h-[404px]">
                {/* 输入框容器 */}
                <div className="relative flex h-full flex-col">
                  <div className="flex justify-between items-center mb-1.5">
                    <label htmlFor="qrContent" className="text-xs font-medium text-zinc-600">
                      编码内容
                    </label>
                    <span className="text-xs text-zinc-400">
                      {content.length}/2000
                    </span>
                  </div>

                  <div className="relative flex-1">
                    <textarea
                      ref={textareaRef}
                      id="qrContent"
                      className="h-64 w-full resize-none rounded-xl border border-zinc-200 bg-zinc-50/70 px-4 py-3 pr-9 text-sm leading-6 text-zinc-900 transition focus:border-transparent focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 lg:h-full"
                      value={content}
                      onChange={(e) => {
                        if (e.target.value.length <= 2000) {
                          setContent(e.target.value);
                        }
                      }}
                      onKeyDown={handleKeyDown}
                      maxLength={2000}
                      placeholder="https://www.example.com 或需要分享的一段文字"
                    />

                    {/* 清空按钮 */}
                    {hasContent && (
                      <button
                        onClick={handleClear}
                        className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-full bg-zinc-200 hover:bg-zinc-300 text-zinc-500 hover:text-zinc-700 transition-colors cursor-pointer"
                        aria-label="清空内容"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M18 6L6 18M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>

                  <p className="mt-3 text-xs text-zinc-400">
                    输入即生成，无需点击按钮。按 Ctrl + Enter 打开美化编辑器。
                  </p>
                </div>
              </div>

              {/* 右侧：QR 预览区 */}
              <div className="w-full rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm shadow-zinc-200/70 sm:p-5">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-600">二维码预览</span>
                  <span className={`rounded-full px-2 py-1 text-[11px] font-medium ${hasContent ? "bg-blue-50 text-blue-600" : "bg-zinc-100 text-zinc-400"}`}>
                    {hasContent ? "已生成" : "等待输入"}
                  </span>
                </div>
                <div className="relative mx-auto aspect-square w-full max-w-[320px] overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50">
                  {/* QR 容器 — 始终渲染，hidden 当无内容时 */}
                  <div
                    ref={previewRef}
                    className={`qr-container w-full h-full ${hasContent ? "" : "hidden"}`}
                  />

                  {/* 空状态占位 */}
                  {!hasContent && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <div className="mb-3" aria-hidden="true">
                        <div className="grid grid-cols-5 gap-1.5 opacity-15">
                          {Array.from({ length: 25 }).map((_, i) => {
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
                      <p className="text-sm text-zinc-400">请输入内容生成二维码</p>
                    </div>
                  )}
                </div>

                {/* 操作按钮 */}
                {hasContent && (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
                    <button
                      onClick={handleDownload}
                      disabled={isDownloading}
                      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition-all cursor-pointer ${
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
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-zinc-100 px-4 py-2.5 text-sm font-medium text-zinc-700 transition-all cursor-pointer hover:bg-zinc-200 active:scale-[0.98]"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M12 20h9M16.5 3.5a2.121 2.121 0 113 3L7 19l-4 1 1-4L16.5 3.5z" />
                      </svg>
                      美化二维码
                    </button>
                  </div>
                )}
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
                输入内容即时生成二维码，支持基础美化和下载，无需注册登录。
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  title: "输入网址或文本",
                  desc: "在输入框中输入内容，二维码实时自动生成。",
                },
                {
                  step: "02",
                  title: "确认预览效果",
                  desc: "右侧区域实时展示生成的二维码，所见即所得。",
                },
                {
                  step: "03",
                  title: "下载或进入美化",
                  desc: "一键下载 PNG，或进入美化编辑器调整样式。",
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
          initialConfig={{
            ...editorConfig,
            data: content || editorConfig.data,
          }}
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
