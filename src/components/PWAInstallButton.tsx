import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  useBodyScrollLock(showGuide);

  if (isInstalled) {
    return null;
  }

  const handleAction = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  if (variant === 'compact' && !isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'card' ? (
        <section
          aria-label="Install Tramonto AI App"
          className="bg-white rounded-[28px] p-6 border border-[#E7E5DC]/80 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/app-icon.png"
              alt="Tramonto AI icon"
              className="w-11 h-11 rounded-2xl bg-black object-cover shrink-0 border border-[#E7E5DC]"
            />
            <div className="min-w-0">
              <h2 className="font-display text-base font-bold text-[#17261C] truncate">
                Add to Home Screen
              </h2>
              <p className="text-xs text-[#636961] mt-0.5">
                {isInstallable
                  ? 'Install Tramonto AI directly on this device for full-screen launch.'
                  : isIOS
                    ? 'Tap Share in Safari and Add to Home Screen for the Tramonto AI icon.'
                    : 'Install Tramonto AI from your browser menu to use the homescreen icon.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleAction}
            className="px-4 py-2.5 rounded-full bg-[#17261C] hover:bg-[#223629] text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5 shrink-0"
          >
            {isInstallable ? (
              <>
                <Download className="w-3.5 h-3.5 text-[#FFC800]" />
                <span>Install App</span>
              </>
            ) : (
              <>
                <Smartphone className="w-3.5 h-3.5 text-[#FFC800]" />
                <span>How to add</span>
              </>
            )}
          </button>
        </section>
      ) : (
        <button
          type="button"
          onClick={handleAction}
          className="w-full flex items-center justify-center gap-2 rounded-2xl border border-[#E7E5DC] bg-white hover:bg-[#FAF9F5] px-3.5 py-2.5 text-xs font-semibold text-[#17261C] transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#FF8A00]" />
          <span>{isIOS ? 'Install on iOS' : 'Install Tramonto AI'}</span>
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#F4F3EC] flex flex-col overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Add Tramonto AI to Home Screen"
        >
          <div className="flex items-center justify-between px-6 py-5 bg-white border-b border-[#E7E5DC]">
            <div className="flex items-center gap-3">
              <img
                src="/app-icon.png"
                alt="Tramonto AI icon"
                className="w-9 h-9 rounded-xl bg-black object-cover"
              />
              <h3 className="font-display text-lg font-bold text-[#17261C]">
                Add Tramonto AI to Home Screen
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close install instructions"
              className="w-10 h-10 rounded-full bg-[#F4F3EC] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="max-w-md w-full mx-auto p-6 space-y-5">
            <div className="bg-white rounded-[24px] p-5 border border-[#E7E5DC] space-y-3 text-sm text-[#17261C]">
              <p className="font-display font-bold text-base">iPhone / iPad (Safari)</p>
              <ol className="list-decimal list-inside space-y-1.5 text-[#636961]">
                <li>Open this Netlify link in Safari.</li>
                <li>Tap the Share icon at the bottom or top toolbar.</li>
                <li>Select Add to Home Screen and confirm Tramonto AI.</li>
              </ol>
            </div>

            <div className="bg-white rounded-[24px] p-5 border border-[#E7E5DC] space-y-3 text-sm text-[#17261C]">
              <p className="font-display font-bold text-base">Android (Chrome)</p>
              <ol className="list-decimal list-inside space-y-1.5 text-[#636961]">
                <li>Open the browser menu in the top-right corner.</li>
                <li>Tap Install app or Add to Home screen.</li>
                <li>Confirm to place the Tramonto AI icon on your homescreen.</li>
              </ol>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-3.5 rounded-full bg-[#17261C] text-white font-semibold text-sm cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
}
