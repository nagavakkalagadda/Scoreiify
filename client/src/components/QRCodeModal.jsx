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
      downloadLink.download = `Scoreify-Match-${matchCode}.png`;
      downloadLink.href = pngFile;
      downloadLink.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="glass-panel border border-white/20 rounded-2xl max-w-sm w-full p-6 text-center relative shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/10"
        >
          <X size={20} />
        </button>

        <span className="text-[10px] font-black uppercase tracking-widest text-[#00D68F] bg-[#00D68F]/10 px-2 py-0.5 rounded border border-[#00D68F]/30">
          SCAN & WATCH LIVE
        </span>

        <h3 className="text-xl font-black text-white mt-2 mb-1">{title || 'Cricket Match'}</h3>
        <p className="text-xs text-gray-400 mb-6">
          Share this unique QR code with spectators for instant zero-login match access.
        </p>

        {/* QR Code Container */}
        <div className="bg-white p-4 rounded-xl inline-block shadow-lg mx-auto mb-4">
          <QRCodeSVG
            id="match-qr-svg"
            value={matchUrl}
            size={180}
            level="H"
            includeMargin={true}
          />
        </div>

        {/* Match Code Display */}
        <div className="bg-black/50 border border-white/10 rounded-xl p-3 mb-6">
          <span className="text-[10px] text-gray-400 font-semibold block uppercase">
            Official 6-Character Scoreify ID
          </span>
          <span className="text-2xl font-mono font-black text-[#00D68F] tracking-widest">
            {matchCode}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            onClick={handleCopyLink}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all border border-white/15"
          >
            {copied ? <Check size={14} className="text-[#00D68F]" /> : <Copy size={14} />}
            {copied ? 'Copied!' : 'Copy Link'}
          </button>
          <button
            onClick={handleDownloadQR}
            className="flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#00D68F] hover:bg-[#B8FF5A] text-black text-xs font-black transition-all shadow-neon"
          >
            <Download size={14} />
            Download QR
          </button>
        </div>
      </div>
    </div>
  );
}
