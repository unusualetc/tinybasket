import React, { useEffect, useState } from 'react';
import { ANALYTICS_PREFERENCES_EVENT, isAnalyticsAvailable, type AnalyticsConsent as Consent } from '../../lib/ga4';

interface Props {
  decision: Consent | null | undefined;
  onDecision: (value: Consent) => void;
}

export const AnalyticsConsent: React.FC<Props> = ({ decision, onDecision }) => {
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    const open = () => setEditing(true);
    window.addEventListener(ANALYTICS_PREFERENCES_EVENT, open);
    return () => window.removeEventListener(ANALYTICS_PREFERENCES_EVENT, open);
  }, []);
  if (!isAnalyticsAvailable() || decision === undefined || (decision !== null && !editing)) return null;
  const choose = (value: Consent) => {
    onDecision(value);
    setEditing(false);
  };
  return (
    <aside aria-label="Preferensi analitik" className="fixed bottom-3 left-3 right-3 sm:right-auto sm:w-[380px] z-[150] rounded-2xl border border-[#6B1F2B]/20 bg-[#FFFDF8] p-4 shadow-lg text-[#4A2525]">
      <p className="font-display text-base font-bold text-[#6B1F2B]">Preferensi analitik</p>
      <p className="mt-1 text-xs leading-relaxed">Izinkan Google Analytics untuk membantu kami memahami kunjungan dan memperbaiki pengalaman Bunda. Analitik tidak diperlukan untuk berbelanja.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => choose('granted')} className="rounded-xl bg-[#6B1F2B] px-3 py-2 text-xs font-bold text-white">Izinkan analitik</button>
        <button type="button" onClick={() => choose('denied')} className="rounded-xl border border-[#6B1F2B] px-3 py-2 text-xs font-bold text-[#6B1F2B]">Tolak</button>
        <a href="/kebijakan-privasi" className="text-xs underline text-[#6B1F2B]">Kebijakan privasi</a>
      </div>
    </aside>
  );
};
