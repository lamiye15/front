import React, { useState } from 'react';
import {
  X,
  FileCheck2,
  Search,
  ShieldCheck,
  UserCheck,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Building2,
} from 'lucide-react';
import { Villa } from '../data/villas';
import { checkKupcaCodeApi, KupcaCheckResult } from '../services/api';
import { useModalBehavior } from '../hooks/useModalBehavior';

interface KupcaLiveVerifierModalProps {
  isOpen: boolean;
  villas: Villa[];
  onClose: () => void;
  onSelectVilla: (villa: Villa) => void;
}

export const KupcaLiveVerifierModal: React.FC<KupcaLiveVerifierModalProps> = ({
  isOpen,
  villas,
  onClose,
  onSelectVilla,
}) => {
  const [kupcaInput, setKupcaInput] = useState('KUP-AZ-104501');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<KupcaCheckResult | null>(null);

  useModalBehavior(isOpen, onClose);

  if (!isOpen) return null;

  const handleCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      const res = await checkKupcaCodeApi(kupcaInput);
      setResult(res);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSampleClick = async (code: string) => {
    setKupcaInput(code);
    setIsLoading(true);
    try {
      const res = await checkKupcaCodeApi(code);
      setResult(res);
    } finally {
      setIsLoading(false);
    }
  };

  const matchedVilla = result?.villaId ? villas.find((v) => v.id === result.villaId) : null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-[2rem] sm:rounded-[2.5rem] border border-emerald-400/30 bg-neutral-900 p-5 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          title="Bağla (ESC)"
          className="sticky float-right top-0 z-20 -mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-neutral-800 text-neutral-200 hover:bg-amber-400 hover:text-neutral-950 transition-colors cursor-pointer"
          aria-label="Bağla"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400 text-neutral-950 shadow-lg shadow-emerald-500/20">
            <FileCheck2 className="h-6 w-6" />
          </span>
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400">
              Azərbaycanda İlk — Rəsmi Əmlak & Sahibkar Təhlükəsizliyi
            </span>
            <h3 className="text-xl font-extrabold text-white">
              Kupça (Çıxarış) və Sahibkar Reyestr Yoxlayıcısı
            </h3>
          </div>
        </div>

        <p className="mt-3 text-xs text-neutral-300 leading-relaxed">
          Saxta elanların və dələduzluğun qarşısını almaq üçün <strong>bagevim.az</strong>-da hər bir bağ evi rəsmi{' '}
          <strong>Kupça (Çıxarış)</strong> reyestr kodu ilə sahibkarın adına bağlanır. İstənilən evin Kupça kodunu
          daxil edib həqiqi mülkiyyətçisini yoxlaya bilərsiniz.
        </p>

        {/* Quick Sample Kupça Pills */}
        <div className="mt-4">
          <span className="text-[11px] font-semibold text-neutral-400 block mb-1.5">
            Nümunə qeydiyyatlı Kupça kodları (Bir kliklə yoxla):
          </span>
          <div className="flex flex-wrap gap-1.5">
            {['KUP-AZ-104501', 'KUP-AZ-104502', 'KUP-AZ-104503', 'KUP-AZ-104515', 'KUP-AZ-104530'].map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => handleSampleClick(code)}
                className={`rounded-full border px-3 py-1 font-mono text-xs font-bold transition-all cursor-pointer ${
                  kupcaInput === code
                    ? 'border-emerald-400 bg-emerald-400/20 text-emerald-300'
                    : 'border-white/10 bg-neutral-950 text-neutral-400 hover:text-white'
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        {/* Search Form */}
        <form onSubmit={handleCheck} className="mt-4 flex gap-2">
          <input
            type="text"
            required
            placeholder="Məs: KUP-AZ-104501"
            value={kupcaInput}
            onChange={(e) => setKupcaInput(e.target.value.toUpperCase())}
            className="flex-1 rounded-2xl border border-white/15 bg-neutral-950 px-4 py-3 font-mono text-sm font-bold text-white placeholder:text-neutral-500 focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-400 px-5 py-3 text-xs sm:text-sm font-extrabold text-neutral-950 hover:bg-emerald-300 transition-colors cursor-pointer"
          >
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>Yoxla</span>
          </button>
        </form>

        {/* Verification Result */}
        {result && (
          <div
            className={`mt-5 rounded-3xl border p-5 space-y-3 ${
              result.found
                ? 'border-emerald-400/40 bg-emerald-500/10'
                : result.isValidFormat
                ? 'border-amber-400/40 bg-amber-500/10'
                : 'border-red-500/40 bg-red-500/10'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {result.found ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-amber-400" />
                )}
                <span className="text-sm font-extrabold text-white">
                  {result.found
                    ? 'Rəsmi Reyestrdə Təsdiqləndi!'
                    : result.isValidFormat
                    ? 'Yeni Qeydiyyat Üçün Açıq Kupça'
                    : 'Yanlış Kupça Formatı'}
                </span>
              </div>
              <span className="rounded-full bg-neutral-950 px-3 py-1 font-mono text-xs font-bold text-emerald-400 border border-emerald-400/30">
                {result.normalizedKupcaCode}
              </span>
            </div>

            <p className="text-xs text-neutral-200 leading-relaxed">{result.message}</p>

            {result.found && (
              <div className="rounded-2xl border border-white/10 bg-neutral-950/90 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400 flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-amber-400" />
                    Bağ Evi Mülkü:
                  </span>
                  <strong className="text-white">{result.villaTitle}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-amber-400" />
                    Bölgə:
                  </span>
                  <strong className="text-amber-300">{result.region}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-400 flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                    Rəsmi Sahibkar:
                  </span>
                  <strong className="text-emerald-300">
                    {result.hostName} ({result.hostId})
                  </strong>
                </div>
                {result.hostPhone && (
                  <div className="flex items-center justify-between">
                    <span className="text-neutral-400">Sahibkarın AZ Nömrəsi:</span>
                    <strong className="text-white font-mono">{result.hostPhone}</strong>
                  </div>
                )}

                {matchedVilla && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onSelectVilla(matchedVilla);
                      }}
                      className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-extrabold text-neutral-950 hover:bg-amber-300 transition-colors cursor-pointer"
                    >
                      Bu Bağ Evinin Fotolarına və Detallarına Bax →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-white/10 bg-neutral-950/60 p-3.5 text-[11px] text-neutral-400">
          <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
          <span>
            100% Təhlükəsiz Bron Zəmanəti: Yalnız Kupça kodu təsdiqlənmiş bağ evləri bagevim.az-da "Rəsmi Kupçalı"
            nişanı alır.
          </span>
        </div>
      </div>
    </div>
  );
};
