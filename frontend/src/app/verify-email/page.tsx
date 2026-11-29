'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get('token') || '';
  const [token, setToken] = useState(tokenFromUrl);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>(
    tokenFromUrl ? 'loading' : 'idle'
  );
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!tokenFromUrl) return;
    api
      .post('/auth/verify-email', { token: tokenFromUrl })
      .then((res) => {
        setStatus('success');
        setMessage(res.data.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(getApiErrorMessage(err, 'Verification failed'));
      });
  }, [tokenFromUrl]);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    try {
      const res = await api.post('/auth/verify-email', { token });
      setStatus('success');
      setMessage(res.data.message);
    } catch (err) {
      setStatus('error');
      setMessage(getApiErrorMessage(err, 'Verification failed'));
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-900">Email Verification</h1>

      {status === 'loading' && (
        <p className="mt-4 text-sm text-slate-600">Verifying your email address...</p>
      )}

      {status === 'success' && (
        <div role="status" className="mt-4 space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
          <Link
            href="/login"
            className="inline-flex w-full justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Continue to Sign in
          </Link>
        </div>
      )}

      {status === 'error' && (
        <div role="alert" className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{message}</span>
        </div>
      )}

      {(status === 'idle' || status === 'error') && (
        <form onSubmit={handleManualSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="token" className="block text-sm font-medium text-slate-700">
              Verification Token
            </label>
            <input
              id="token"
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              placeholder="Paste verification token"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Verify Email
          </button>
        </form>
      )}
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <main id="main-content" className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-600">Loading...</div>}>
        <VerifyEmailContent />
      </Suspense>
    </main>
  );
}
