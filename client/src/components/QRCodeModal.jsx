import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { X, Copy, Download, Share2, Check } from 'lucide-react';

export default function QRCodeModal({ matchCode, title, isOpen, onClose }) {
  const [copied, setCopied] = React.useState(false);
  const matchUrl = `${window.location.origin}/live/${matchCode}`;

  if (!isOpen) return null;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(matchUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    const svg = document.getElementById('match-qr-svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = `SCOREIIFY-Match-${matchCode}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80">
      <div className="bg-[#11141c] border border-white/[0.08] rounded-2xl max-w-sm w-full p-6 text-center relative shadow-xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[#7a8296] hover:text-white p-1 rounded-lg"
        >
          <X size={18} />
        </button>

        <span className="text-[11px] font-mono text-[#a3a9b8] bg-[#1a1e28] px-2 py-0.5 rounded border border-white/[0.06]">
          Match QR code
        </span>

        <h3 className="text-base font-semibold text-white mt-3 mb-1">{title || 'Cricket Match'}</h3>
        <p className="text-xs text-[#a3a9b8] mb-5">
          Scan with a phone camera to watch live scores
        </p>

        {/* QR Code Container */}
        <div className="bg-white p-3 rounded-xl inline-block mx-auto mb-4">
          <QRCodeSVG
            id="match-qr-svg"
            value={matchUrl}
            size={180}
            level="H"
            includeMargin={true}
          />
        </div>

        {/* Match Code Display */}
        <div className="bg-[#0b0d14] border border-white/[0.08] rounded-xl p-3 mb-5">
          <span className="text-[11px] text-[#7a8296] font-mono block">
            Match ID
          </span>
          <span className="text-xl font-mono text-emerald-400 tracking-wider">
            {matchCode}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={handleCopyLink}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#1a1e28] hover:bg-[#232836] text-[#eef0f5] text-xs font-medium transition-colors duration-150 border border-white/[0.08]"
          >
            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy link'}
          </button>
          <button
            onClick={handleDownloadQR}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-black text-xs font-medium transition-colors duration-150"
          >
            <Download size={14} />
            <span>Save QR</span>
          </button>
        </div>
      </div>
    </div>
  );
}
