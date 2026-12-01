import React, { useState } from 'react';
import {
  Compass,
  User,
  CheckCircle2,
  Building2,
  ShieldCheck,
  Sparkles,
  FileCheck2,
  MapPin,
  PlusCircle,
  Menu,
  X,
  Phone,
  Home,
} from 'lucide-react';
import { UserProfile } from '../services/api';
import { AppRoute } from '../utils/seo';

interface HeaderProps {
  currentUser?: UserProfile | null;
  onOpenAuth: () => void;
  onPostListing: () => void;
  onOpenAdminPanel: () => void;
  onOpenAiConcierge: () => void;
  onOpenKupcaChecker: () => void;
  onNavigateSection: (id: string) => void;
  onNavigateRoute: (route: AppRoute) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  onOpenAuth,
  onPostListing,
  onOpenAdminPanel,
  onOpenAiConcierge,
  onOpenKupcaChecker,
  onNavigateSection,
  onNavigateRoute,
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleMobileAction = (fn: () => void) => {
    setIsMobileMenuOpen(false);
    fn();
  };

  return (
    <aside className="fixed top-3 sm:top-5 left-1/2 -translate-x-1/2 z-50 w-[96%] max-w-7xl">
      <header className="relative flex items-center justify-between gap-2 sm:gap-3 rounded-full border border-white/20 bg-neutral-950/90 px-3 sm:px-5 py-2 sm:py-2.5 shadow-[0_25px_60px_-12px_rgba(0,0,0,0.85),0_0_25px_rgba(245,158,11,0.12)] backdrop-blur-2xl ring-1 ring-white/10 transition-all duration-300">
        {/* Loqo Hissəsi */}
        <div className="flex items-center gap-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setIsMobileMenuOpen(false);
              onNavigateRoute('home');
            }}
            id="brand-logo-container"
            className="group relative flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-black p-0.5 shadow-lg shadow-amber-500/20 ring-2 ring-amber-400/40 transition-all duration-300 hover:scale-105 hover:ring-amber-400 cursor-pointer overflow-hidden"
            aria-label="bagevim.az ana səhifə"
            title="bagevim.az ana səhifə"
          >
            <img
              src="/logo.jpeg"
              alt="bagevim.az — Azərbaycanın bağ evləri və villaları loqosu"
              width={44}
              height={44}
              decoding="async"
              className="h-full w-full rounded-full object-contain object-center transition-transform duration-300 group-hover:scale-110"
              onError={(e) => {
                e.currentTarget.src = '/assets/aistudio/Gemini_Generated_Image_j6n1npj6n1npj6n1_copy_1275488f.jpeg';
              }}
            />
          </a>
        </div>

        {/* Birsətirli naviqasiya keçidləri (Desktop) */}
        <nav aria-label="Əsas naviqasiya" className="hidden xl:flex items-center gap-1 text-xs font-semibold text-neutral-300">
          <button
            type="button"
            onClick={() => onNavigateSection('interactive-map-section')}
            className="rounded-full px-3 py-1.5 transition-all hover:bg-white/10 hover:text-amber-300 cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <MapPin className="h-3.5 w-3.5 text-amber-400" />
            <span>Canlı Xəritə</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('villas-grid')}
            className="rounded-full px-3 py-1.5 transition-all hover:bg-white/10 hover:text-amber-300 cursor-pointer whitespace-nowrap shrink-0"
          >
            Elanlar
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('regions-section')}
            className="rounded-full px-3 py-1.5 transition-all hover:bg-white/10 hover:text-amber-300 cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Compass className="h-3.5 w-3.5 text-amber-400" />
            <span>Regionlar</span>
          </button>
          <a
            href="/elaqe"
            onClick={(e) => {
              e.preventDefault();
              onNavigateRoute('contact');
            }}
            className="rounded-full px-3 py-1.5 transition-all hover:bg-white/10 hover:text-amber-300 cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <Phone className="h-3.5 w-3.5 text-amber-400" />
            <span>Əlaqə</span>
          </a>
          <button
            type="button"
            onClick={onOpenAiConcierge}
            className="rounded-full bg-amber-400/15 border border-amber-400/35 px-3 py-1.5 text-amber-300 hover:bg-amber-400/25 transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 font-bold"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>AI Bələdçi</span>
          </button>
          <button
            type="button"
            onClick={onOpenKupcaChecker}
            className="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1.5 text-emerald-300 hover:bg-emerald-500/25 transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 font-bold"
          >
            <FileCheck2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Kupça Yoxla</span>
          </button>
        </nav>

        {/* Sağ tərəf: Giriş, + Elan yerləşdir və Mobil Menyu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile / Tablet Quick AI Button */}
          <button
            type="button"
            onClick={onOpenAiConcierge}
            className="xl:hidden inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-400/15 px-2.5 py-2 text-[11px] font-bold text-amber-300 cursor-pointer"
            title="AI Bağ Evi Bələdçisi"
            aria-label="AI Bağ Evi Bələdçisi"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span className="hidden sm:inline">AI Seçim</span>
          </button>

          {/* Admin Panel YALNIZ Admin hesabı ilə daxil olduqda görünür */}
          {currentUser?.role === 'Admin' && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-purple-400/40 bg-purple-500/20 px-3.5 py-2 text-xs font-bold text-purple-200 hover:bg-purple-500/30 transition-all cursor-pointer"
              title="İdarəetmə Paneli"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-purple-300 shrink-0" />
              <span>İdarəetmə</span>
            </button>
          )}

          {/* Vahid "Giriş" / "Şəxsi Kabinet" düyməsi */}
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-neutral-900/90 px-3 sm:px-4 py-2 text-xs font-semibold text-neutral-200 hover:border-amber-400/60 hover:text-white transition-all cursor-pointer"
          >
            {currentUser?.role === 'Host' ? (
              <Building2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            ) : (
              <User className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            )}
            <span className="max-w-[90px] sm:max-w-[130px] truncate">
              {currentUser ? currentUser.fullName.split(' ')[0] : 'Giriş'}
            </span>
            {currentUser?.isEmailVerified && (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            )}
          </button>

          {/* "+ Elan yerləşdir" düyməsi */}
          <button
            type="button"
            onClick={onPostListing}
            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-400 via-emerald-500 to-emerald-500 px-3 sm:px-5 py-2 text-xs font-extrabold text-neutral-950 shadow-lg shadow-emerald-500/25 transition-all duration-300 hover:brightness-110 hover:scale-105 active:scale-95 whitespace-nowrap cursor-pointer"
          >
            <PlusCircle className="h-4 w-4 shrink-0" />
            <span className="hidden xs:inline sm:inline">Elan yerləşdir</span>
            <span className="sm:hidden">Elan</span>
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-expanded={isMobileMenuOpen}
            aria-label={isMobileMenuOpen ? 'Menyunu bağla' : 'Naviqasiya menyusunu aç'}
            className="xl:hidden flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-neutral-900 text-neutral-200 hover:border-amber-400/50 hover:text-amber-300 transition-colors cursor-pointer"
          >
            {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Dropdown Navigation Drawer */}
      {isMobileMenuOpen && (
        <nav
          aria-label="Mobil naviqasiya menyusu"
          className="xl:hidden mt-2 rounded-3xl border border-white/15 bg-neutral-950/95 p-3 shadow-2xl backdrop-blur-2xl"
        >
          <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleMobileAction(() => onNavigateRoute('home'))}
              className="flex items-center gap-2 rounded-2xl border border-white/10 bg-neutral-900/80 px-3.5 py-2.5 text-neutral-200 hover:border-amber-400/40 hover:text-amber-300 cursor-pointer"
            >
              <Home className="h-4 w-4 text-amber-400" />
              <span>Ana Səhifə</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileAction(() => onNavigateSection('villas-grid'))}
              className="flex items-center gap-2 rounded-2xl border border-white/10 bg-neutral-900/80 px-3.5 py-2.5 text-neutral-200 hover:border-amber-400/40 hover:text-amber-300 cursor-pointer"
            >
              <Compass className="h-4 w-4 text-amber-400" />
              <span>Bütün Elanlar</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileAction(() => onNavigateSection('interactive-map-section'))}
              className="flex items-center gap-2 rounded-2xl border border-white/10 bg-neutral-900/80 px-3.5 py-2.5 text-neutral-200 hover:border-amber-400/40 hover:text-amber-300 cursor-pointer"
            >
              <MapPin className="h-4 w-4 text-amber-400" />
              <span>Canlı Xəritə</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileAction(onOpenKupcaChecker)}
              className="flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2.5 text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
            >
              <FileCheck2 className="h-4 w-4 text-emerald-400" />
              <span>Kupça Yoxla</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileAction(() => onNavigateRoute('contact'))}
              className="flex items-center gap-2 rounded-2xl border border-white/10 bg-neutral-900/80 px-3.5 py-2.5 text-neutral-200 hover:border-amber-400/40 hover:text-amber-300 cursor-pointer"
            >
              <Phone className="h-4 w-4 text-amber-400" />
              <span>Əlaqə</span>
            </button>
            <button
              type="button"
              onClick={() => handleMobileAction(onOpenAiConcierge)}
              className="flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-amber-300 hover:bg-amber-400/20 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>AI Bələdçi</span>
            </button>
          </div>
          {currentUser?.role === 'Admin' && (
            <button
              type="button"
              onClick={() => handleMobileAction(onOpenAdminPanel)}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-purple-400/40 bg-purple-500/20 px-3.5 py-2.5 text-xs font-bold text-purple-200 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>İdarəetmə Paneli</span>
            </button>
          )}
        </nav>
      )}
    </aside>
  );
};
