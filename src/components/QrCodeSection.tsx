import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, Download } from "lucide-react";

const SHARED_APP_URL =
  "https://ais-pre-6ystn3f4eykgejdy7j2rui-786452322761.europe-west2.run.app";

function getDefaultSiteUrl(): string {
  if (typeof window === "undefined") return SHARED_APP_URL;
  const origin = window.location.origin;
  if (
    origin.includes("localhost") ||
    origin.includes("127.0.0.1") ||
    origin.includes("ais-dev-")
  ) {
    return SHARED_APP_URL;
  }
  return origin;
}

export function QrCodeSection() {
  const [targetUrl, setTargetUrl] = useState<string>(getDefaultSiteUrl);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [qrSvg, setQrSvg] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const currentOrigin =
    typeof window !== "undefined" ? window.location.origin : SHARED_APP_URL;

  useEffect(() => {
    let cancelled = false;
    const value = targetUrl.trim() || SHARED_APP_URL;

    async function generate() {
      try {
        setError(null);
        const [dataUrl, svgString] = await Promise.all([
          QRCode.toDataURL(value, {
            width: 512,
            margin: 2,
            errorCorrectionLevel: "M",
            color: {
              dark: "#1E1B18",
              light: "#FAF6EE",
            },
          }),
          QRCode.toString(value, {
            type: "svg",
            margin: 2,
            errorCorrectionLevel: "M",
            color: {
              dark: "#1E1B18",
              light: "#FAF6EE",
            },
          }),
        ]);

        if (!cancelled) {
          setQrDataUrl(dataUrl);
          setQrSvg(svgString);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Unable to generate QR code."
          );
        }
      }
    }

    generate();
    return () => {
      cancelled = true;
    };
  }, [targetUrl]);

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = "lili-voice-assistant-qr.png";
    link.click();
  };

  const handleDownloadSvg = () => {
    if (!qrSvg) return;
    const blob = new Blob([qrSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "lili-voice-assistant-qr.svg";
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl.trim() || SHARED_APP_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored if blocked
    }
  };

  return (
    <section
      id="qr-code"
      className="border-t border-[#1E1B18]/10 py-20 md:py-24"
    >
      <div className="mx-auto max-w-5xl px-6">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="text-xs tracking-[0.18em] text-[#6B625A] uppercase">
              Direct Mobile Access
            </p>
            <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#1E1B18] sm:text-4xl [text-wrap:balance]">
              Scan to speak with Lili on your phone.
            </h2>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-[#574F48]">
              Share or scan this QR code to open Lili directly on any mobile
              device, or download a print-ready copy for business cards and
              portfolios.
            </p>

            <div className="mt-8 space-y-4">
              <div>
                <label
                  htmlFor="qr-url-input"
                  className="block text-xs tracking-wider text-[#6B625A] uppercase"
                >
                  Encoded Website URL
                </label>
                <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                  <input
                    id="qr-url-input"
                    type="url"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder={SHARED_APP_URL}
                    className="flex-1 rounded-lg border border-[#1E1B18]/15 bg-[#F4EFE4] px-3.5 py-2.5 text-sm text-[#1E1B18] focus:border-[#1E1B18]/40 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#1E1B18]/15 bg-[#F4EFE4] px-4 py-2.5 text-xs font-medium text-[#1E1B18] transition-colors hover:bg-[#EAE1CE] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1E1B18]"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy Link
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[#6B625A]">
                <button
                  type="button"
                  onClick={() => setTargetUrl(SHARED_APP_URL)}
                  className={`cursor-pointer underline-offset-4 transition-colors hover:text-[#1E1B18] ${
                    targetUrl === SHARED_APP_URL
                      ? "font-medium text-[#1E1B18] underline"
                      : ""
                  }`}
                >
                  Shared App URL
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setTargetUrl(currentOrigin)}
                  className={`cursor-pointer underline-offset-4 transition-colors hover:text-[#1E1B18] ${
                    targetUrl === currentOrigin
                      ? "font-medium text-[#1E1B18] underline"
                      : ""
                  }`}
                >
                  Current Session URL
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!qrDataUrl}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#1E1B18] px-4 py-2.5 text-xs font-medium text-[#FAF6EE] transition-colors hover:bg-[#342F2A] disabled:opacity-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1E1B18]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download PNG
                </button>
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  disabled={!qrSvg}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#1E1B18]/20 bg-[#F4EFE4] px-4 py-2.5 text-xs font-medium text-[#1E1B18] transition-colors hover:bg-[#EAE1CE] disabled:opacity-50 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#1E1B18]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download SVG
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <div className="flex flex-col items-center rounded-xl border border-[#1E1B18]/12 bg-[#F4EFE4] p-7">
              {error ? (
                <div className="flex h-56 w-56 items-center justify-center text-center text-xs text-[#8C3B2B]">
                  {error}
                </div>
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR code linking to ${targetUrl}`}
                  className="h-56 w-56 rounded-md border border-[#1E1B18]/10 bg-[#FAF6EE]"
                />
              ) : (
                <div className="flex h-56 w-56 items-center justify-center text-xs text-[#6B625A]">
                  Generating QR code...
                </div>
              )}
              <p className="mt-4 font-serif text-lg font-medium text-[#1E1B18]">
                Lili · Voice Assistant
              </p>
              <p className="mt-0.5 text-xs text-[#6B625A]">
                English · Español · Português · 한국어
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
