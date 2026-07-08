"use client";

import { useRef, useCallback } from "react";
import QRCodeStyling from "@/lib/qr-code-styling";
import type { Options } from "@/lib/qr-code-styling";
import { DEFAULT_QR_OPTIONS, formatTimestamp, normalizeEditorConfig } from "@/app/lib/qr-types";
import type { EditorConfig } from "@/app/lib/qr-types";

export function buildQROptions(
  config: EditorConfig,
  width: number,
  height: number,
  isExport: boolean,
): Options {
  const normalized = normalizeEditorConfig(config);
  const { eyeUseCustomColor, eyeCustomColor, dotColor, eyeType, eyeDotType } = normalized;
  const eyeColor = eyeUseCustomColor ? eyeCustomColor : dotColor;

  const opts: Options = {
    ...DEFAULT_QR_OPTIONS,
    width,
    height,
    data: normalized.data,
    margin: normalized.margin,
    qrOptions: {
      typeNumber: (normalized.version || 0) as 0,
      errorCorrectionLevel: normalized.errorCorrectionLevel,
    },
    dotsOptions: {
      type: normalized.dotType,
      color: normalized.dotColor,
      gradient: normalized.dotGradientEnabled
        ? {
            type: normalized.dotGradientType,
            rotation: 0,
            colorStops: [
              { offset: 0, color: normalized.dotColor },
              { offset: 1, color: normalized.dotGradientColor },
            ],
          }
        : undefined,
    },
    cornersSquareOptions: {
      type: eyeType,
      color: eyeColor,
    },
    cornersDotOptions: {
      type: eyeDotType,
      color: eyeColor,
    },
    backgroundOptions: {
      color: normalized.bgColor === "transparent" ? "transparent" : normalized.bgColor,
    },
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: normalized.logoSize,
      margin: 8,
      crossOrigin: "anonymous",
      saveAsBlob: true,
    },
  };

  if (normalized.logo) {
    opts.image = normalized.logo;
  }

  if (isExport) {
    opts.type = "canvas";
    opts.width = 1024;
    opts.height = 1024;
  }

  return opts;
}

export function useQRCode() {
  const qrRef = useRef<QRCodeStyling | null>(null);

  const initQR = useCallback((container: HTMLElement, options?: Options) => {
    if (qrRef.current) {
      qrRef.current.update(options ?? DEFAULT_QR_OPTIONS);
    } else {
      qrRef.current = new QRCodeStyling(options ?? DEFAULT_QR_OPTIONS);
    }
    qrRef.current.append(container);
  }, []);

  const updateQR = useCallback((options: Options, container?: HTMLElement) => {
    if (!qrRef.current) {
      if (container) {
        qrRef.current = new QRCodeStyling(options);
        qrRef.current.append(container);
      }
      return;
    }
    qrRef.current.update(options);
    if (container) {
      qrRef.current.append(container);
    }
  }, []);

  const downloadQR = useCallback(
    async (config: EditorConfig): Promise<void> => {
      // 创建临时实例用于导出高分辨率 PNG
      const exportOptions = buildQROptions(config, 1024, 1024, true);
      const exportQR = new QRCodeStyling(exportOptions);

      const timestamp = formatTimestamp();
      const contentType = /^https?:\/\//i.test(config.data.trim()) ? "url" : "text";
      const filename = `qrcode_${contentType}_${timestamp}`;

      try {
        await exportQR.download({ name: filename, extension: "png" });
      } catch {
        // 降级：尝试 getRawData
        try {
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
        } catch {
          throw new Error("二维码下载失败，请重试");
        }
      }
    },
    [],
  );

  const destroyQR = useCallback(() => {
    qrRef.current = null;
  }, []);

  return { qrRef, initQR, updateQR, downloadQR, destroyQR };
}
