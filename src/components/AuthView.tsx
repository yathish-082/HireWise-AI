import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck, Sparkles, Lock, UserCheck } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase.ts';

interface AuthViewProps {
  onBack: () => void;
  onEnterDemo: () => void;
  onAuthSuccess: () => void;
}

export function AuthView({ onBack, onEnterDemo, onAuthSuccess }: AuthViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      onAuthSuccess();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const rawMsg = err instanceof Error ? err.message : 'Google sign-in failed.';
      if (code === 'auth/unauthorized-domain' || rawMsg.includes('auth/unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'your deployed domain';
        setError(
          `Domain "${host}" is not yet authorized for Firebase Google Sign-In. Add "${host}" in Firebase Console → Authentication → Settings → Authorized domains, then refresh and try again (or use Interactive Demo Mode below).`,
        );
      } else if (code === 'auth/popup-blocked') {
        setError(
          'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again, or use Interactive Demo Mode below.',
        );
      } else if (code === 'auth/popup-closed-by-user') {
        setError('Google sign-in was cancelled before completing.');
      } else {
        setError(rawMsg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FC] dark:bg-[#070B16] text-slate-900 dark:text-slate-100 flex flex-col justify-center px-4 py-12">
      <div className="max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#1D7AFC] dark:hover:text-cyan-400 mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to HireWise AI Overview</span>
        </button>

        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1120] p-8 shadow-sm">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Sign in to HireWise AI
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
              Access your PostgreSQL recruitment workspace, resume screening pipeline, and Gemini AI agents.
            </p>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full py-3 px-4 rounded-full bg-gradient-to-r from-[#1D7AFC] to-[#3B82F6] hover:from-[#1565D8] hover:to-[#2563EB] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors shadow-md shadow-blue-500/20"
          >
            <UserCheck className="w-4 h-4" />
            <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            <span>or explore without signing in</span>
            <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
          </div>

          <button
            type="button"
            onClick={onEnterDemo}
            className="w-full py-2.5 px-4 rounded-full border border-slate-200 dark:border-slate-700 hover:border-[#1D7AFC] dark:hover:border-cyan-400 text-slate-800 dark:text-slate-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-[#1D7AFC]" />
            <span>Launch Interactive Demo Mode</span>
          </button>

          <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <span>
                Firebase Authentication verifies short-lived ID tokens on every backend API route. The first signed-in workspace owner is provisioned with Admin governance rights.
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Lock className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
              <span>
                Additional providers (such as Email/Password) can be enabled anytime in your Firebase Console Authentication settings.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
