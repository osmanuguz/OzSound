import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode, X } from 'lucide-react';

interface QrShareModalProps {
  target: { title: string; subtitle: string; url: string } | null;
  darkMode: boolean;
  onClose: () => void;
}

export const QrShareModal: React.FC<QrShareModalProps> = ({
  target,
  darkMode,
  onClose,
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!target) return;
    setCopied(false);
    QRCode.toDataURL(target.url, {
      width: 512,
      margin: 2,
      color: { dark: '#0c0c0c', light: '#ffffff' },
    })
      .then(setDataUrl)
      .catch(() => setDataUrl(''));
  }, [target]);

  if (!target) return null;

  const borderCls = darkMode ? 'border-white/10' : 'border-neutral-200';

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `ozsound_qr_${target.title.replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ_-]/g, '_')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xs overflow-hidden rounded-3xl border shadow-[0_24px_70px_rgba(0,0,0,0.75)] backdrop-blur-2xl ${
          darkMode
            ? 'border-white/12 bg-[#121216]/92 text-neutral-100'
            : 'border-neutral-200 bg-white/95 text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-5 py-3.5 ${borderCls}`}>
          <div className="flex items-center gap-2 text-xs font-bold tracking-tight">
            <QrCode className="h-4 w-4 text-[#ff5500]" />
            QR Kod ile Paylaş
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition ${
              darkMode
                ? 'border-white/10 bg-white/[0.05] text-neutral-300 hover:border-[#ff5500]/60'
                : 'border-neutral-200 bg-neutral-100 text-neutral-600'
            }`}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-col items-center space-y-3.5 p-5 text-center">
          <div className="rounded-2xl bg-white p-3 shadow-xl">
            {dataUrl ? (
              <img src={dataUrl} alt="QR Kod" className="h-48 w-48" />
            ) : (
              <div className="flex h-48 w-48 items-center justify-center text-xs text-neutral-500">
                Hazırlanıyor...
              </div>
            )}
          </div>
          <div>
            <div className="text-sm font-extrabold tracking-tight">{target.title}</div>
            <div className="text-xs text-neutral-400">{target.subtitle}</div>
          </div>
          <div className="flex w-full gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(target.url).catch(() => {});
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              }}
              className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition ${
                darkMode
                  ? 'border-white/12 bg-white/[0.05] text-neutral-200 hover:border-[#ff5500]/60'
                  : 'border-neutral-300 bg-neutral-100 text-neutral-700'
              }`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" /> Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Kopyala
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#ff5500] px-3 py-2 text-xs font-bold text-white shadow-[0_4px_16px_rgba(255,85,0,0.4)] hover:brightness-110"
            >
              <Download className="h-3.5 w-3.5" /> PNG İndir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
