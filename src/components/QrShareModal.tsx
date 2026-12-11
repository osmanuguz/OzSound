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

  const borderCls = darkMode ? 'border-neutral-800' : 'border-neutral-200';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
      <div
        className={`w-full max-w-xs overflow-hidden rounded-lg border ${borderCls} ${
          darkMode ? 'bg-neutral-950 text-neutral-100' : 'bg-white text-neutral-900'
        }`}
      >
        <div className={`flex items-center justify-between border-b px-4 py-3 ${borderCls}`}>
          <div className="flex items-center gap-2 text-xs font-semibold">
            <QrCode className="h-4 w-4 text-[#ff5500]" />
            QR Kod ile Paylaş
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="cursor-pointer p-1 text-neutral-500 hover:text-current"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col items-center space-y-3 p-5 text-center">
          <div className="rounded-lg bg-white p-3">
            {dataUrl ? (
              <img src={dataUrl} alt="QR Kod" className="h-48 w-48" />
            ) : (
              <div className="flex h-48 w-48 items-center justify-center text-xs text-neutral-500">
                Hazırlanıyor...
              </div>
            )}
          </div>
          <div>
            <div className="text-sm font-bold">{target.title}</div>
            <div className="text-xs text-neutral-500">{target.subtitle}</div>
          </div>
          <div className="flex w-full gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(target.url).catch(() => {});
                setCopied(true);
                window.setTimeout(() => setCopied(false), 2000);
              }}
              className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded border px-3 py-2 text-xs font-medium ${borderCls} hover:border-[#ff5500]`}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" /> Kopyalandı
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Linki Kopyala
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded bg-[#ff5500] px-3 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <Download className="h-3.5 w-3.5" /> PNG İndir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
