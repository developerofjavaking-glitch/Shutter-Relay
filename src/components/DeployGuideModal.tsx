import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { COPY, type Locale } from '../utils/i18n.ts';

interface DeployGuideModalProps {
  open: boolean;
  locale: Locale;
  onClose: () => void;
}

export function DeployGuideModal({ open, locale, onClose }: DeployGuideModalProps) {
  const t = COPY[locale];
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtnRef.current?.focus();

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deploy-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-studio-fade"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#121216] border border-zinc-800 rounded-2xl p-6 sm:p-8 text-zinc-200 shadow-2xl max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-800">
          <div>
            <h2 id="deploy-modal-title" className="font-display text-xl font-semibold text-white">
              {t.deployModalTitle}
            </h2>
            <p className="text-sm text-zinc-400 mt-1">{t.deployModalIntro}</p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={t.closeLabel}
            className="min-w-[40px] min-h-[40px] rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm leading-relaxed">
          <div>
            <h3 className="font-medium text-white mb-2">1. Required Environment Variables</h3>
            <div className="bg-[#09090B] border border-zinc-800 rounded-xl p-4 font-mono text-xs text-zinc-300 space-y-1.5">
              <div>
                <span className="text-rose-400">ACCESS_PASSWORD</span>=your_studio_passcode
              </div>
              <div>
                <span className="text-rose-400">TELEGRAM_BOT_TOKEN</span>=123456:ABC-DEF...
              </div>
              <div>
                <span className="text-rose-400">TELEGRAM_ADMIN_ID</span>=987654321
              </div>
            </div>
            <p className="text-xs text-zinc-400 mt-2">
              {locale === 'bn'
                ? 'ছবি শুধুমাত্র TELEGRAM_ADMIN_ID ইউজারের কাছেই পাঠানো হবে, অন্য কোনো বট ইউজারের কাছে নয়।'
                : 'Photos are strictly routed only to TELEGRAM_ADMIN_ID on the server and never sent to other bot users.'}
            </p>
          </div>

          <div>
            <h3 className="font-medium text-white mb-1.5">2. Vercel Hosting</h3>
            <p className="text-xs text-zinc-400">
              {locale === 'bn'
                ? 'প্রজেক্টটি Vercel-এ ইম্পোর্ট করুন অথবা vercel CLI চালান। vercel.json ও /api ফাংশন আগে থেকেই প্রস্তুত আছে। Project Settings → Environment Variables-এ উপরের ৩টি ভ্যারিয়েবল বসিয়ে দিন।'
                : 'Import the project in Vercel or run `vercel`. `vercel.json` and `/api/*.ts` serverless routes are preconfigured—just add the 3 environment variables in Vercel Project Settings.'}
            </p>
          </div>

          <div>
            <h3 className="font-medium text-white mb-1.5">3. Netlify &amp; Netlify Drop</h3>
            <p className="text-xs text-zinc-400">
              {locale === 'bn'
                ? 'Netlify-তে netlify.toml এবং netlify/functions/api.ts রেডি আছে। আপনি সরাসরি Netlify Drop-এ dist/ ফোল্ডার আপলোড করতে চাইলে একটি Vercel/Express ব্যাকএন্ড URL-এ কানেক্ট করে দিতে পারবেন (লগইন স্ক্রিনের রিলে অপশন থেকে)।'
                : 'Deploy via Git or `netlify deploy --prod` to automatically enable `netlify/functions/api.ts` with server secrets. If using static drag-and-drop on Netlify Drop (`npm run build` → `dist/`), set your deployed Vercel/Express URL in the lock screen relay field or `VITE_API_BASE_URL` so secrets stay off the browser.'}
            </p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-zinc-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            {t.closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
