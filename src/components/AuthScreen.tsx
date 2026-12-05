import React, { useState } from 'react';

interface AuthScreenProps {
  onSignInWithGoogle: () => Promise<void>;
  errorMessage?: string | null;
}

export function AuthScreen({ onSignInWithGoogle, errorMessage }: AuthScreenProps) {
  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleClick = async () => {
    setIsSigningIn(true);
    try {
      await onSignInWithGoogle();
    } finally {
      setIsSigningIn(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F4F3EC] flex items-center justify-center px-6 pt-safe-screen pb-safe-screen">
      <div className="w-full max-w-md bg-white rounded-[32px] p-8 sm:p-10 border border-[#E7E5DC] shadow-sm space-y-8">
        <div className="flex items-center gap-3.5">
          <img
            src="/app-icon.png"
            alt="Tramonto AI icon"
            className="w-12 h-12 rounded-2xl bg-black object-cover shrink-0 shadow-xs"
          />
          <div>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#17261C] leading-none">
              Tramonto{' '}
              <span className="bg-gradient-to-b from-[#ffc800] to-[#ff8a00] bg-clip-text text-transparent">
                AI
              </span>
            </h1>
            <p className="text-xs text-[#636961] mt-1">Calorie &amp; Nutrition Tracker</p>
          </div>
        </div>

        <div className="space-y-2.5">
          <h2 className="font-display text-3xl font-bold tracking-tight text-[#17261C] leading-tight">
            Track meals, training, and recovery in one calm workspace.
          </h2>
          <p className="text-sm text-[#636961] leading-relaxed">
            Sign in with Google to sync your personal calorie baseline, daily food diary,
            gym logs, supplements, and tailored coaching memory securely to your account.
          </p>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="bg-[#D95F3B]/12 border border-[#D95F3B]/30 text-[#8F3318] rounded-2xl px-4 py-3 text-sm"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          disabled={isSigningIn}
          onClick={() => void handleClick()}
          className="w-full h-14 rounded-full bg-[#17261C] hover:bg-[#223629] disabled:opacity-60 text-white font-display font-semibold text-base transition-colors cursor-pointer flex items-center justify-center gap-3"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
            />
          </svg>
          <span>{isSigningIn ? 'Signing in...' : 'Continue with Google'}</span>
        </button>
      </div>
    </div>
  );
}
