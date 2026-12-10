import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={install}
          className="w-full text-left flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-primary-container/70 hover:bg-primary-container transition-colors"
        >
          <div className="flex items-center gap-gutter-md">
            <span
              className="material-symbols-outlined text-primary text-headline-md"
              aria-hidden="true"
            >
              install_mobile
            </span>
            <div>
              <p className="font-label text-label-lg text-on-primary-container">
                Install Clinic App
              </p>
              <p className="font-body text-label-md text-on-primary-container/80">
                Add to home screen for offline use
              </p>
            </div>
          </div>
          <span
            className="material-symbols-outlined text-on-primary-container text-headline-md"
            aria-hidden="true"
          >
            download
          </span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center gap-gutter-xs min-h-[36px] px-gutter-md rounded-md bg-primary text-on-primary font-label text-label-md hover:bg-on-primary-container transition-colors shrink-0 whitespace-nowrap"
      >
        <span className="material-symbols-outlined text-body-md" aria-hidden="true">
          install_mobile
        </span>
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-gutter-xs min-h-[36px] px-gutter-md rounded-md bg-secondary-container text-on-secondary-container font-label text-label-md hover:bg-secondary hover:text-on-secondary transition-colors shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
            ios_share
          </span>
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Install on iPhone or iPad"
            className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-gutter-lg"
          >
            <div className="w-full max-w-sm rounded-lg bg-surface-container-lowest border border-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <h3 className="font-headline text-headline-md text-on-surface">
                Install on iPhone / iPad
              </h3>
              <p className="font-body text-body-md text-on-surface-variant">
                1. Tap the <strong>Share</strong> button in the Safari toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[44px] rounded-md bg-primary text-on-primary font-label text-label-md"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
