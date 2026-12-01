import React, { useState, useEffect, useCallback } from 'react';
import { VILLAS, Villa } from './data/villas';
import { VillaFilters } from './utils/ticker';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { AzerbaijanInteractiveMap } from './components/AzerbaijanInteractiveMap';
import { FeaturedVillas } from './components/FeaturedVillas';
import { AboutSection } from './components/AboutSection';
import { Footer } from './components/Footer';
import { VillaModal } from './components/VillaModal';
import { BookingModal } from './components/BookingModal';
import { AuthModal, AuthModalTab, AccountTypeChoice } from './components/AuthModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { AiSmartConciergeModal } from './components/AiSmartConciergeModal';
import { KupcaLiveVerifierModal } from './components/KupcaLiveVerifierModal';
import { VillaCompareModal } from './components/VillaCompareModal';
import { NotFoundPage } from './components/NotFoundPage';
import { ThankYouPage, ThankYouSummary } from './components/ThankYouPage';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage';
import { TermsOfUsePage } from './components/TermsOfUsePage';
import { ContactPage } from './components/ContactPage';
import { CookieBanner } from './components/CookieBanner';
import { MobileStickyCta } from './components/MobileStickyCta';
import { AiChatWidget } from './components/AiChatWidget';
import {
  fetchVillasFromApi,
  fetchRegionsFromApi,
  toggleFavoriteVillaApi,
  RegionSummaryResponse,
  UserProfile,
  getSavedAuthSession,
  clearAuthSession,
} from './services/api';
import { AZERBAIJAN_REGIONS } from './components/AzerbaijanRegions';
import { Scale, X, MessageCircle } from 'lucide-react';
import {
  AppRoute,
  PAGE_META_MAP,
  applyPageMeta,
  resolveRouteFromPath,
} from './utils/seo';
import {
  initializeAnalyticsWithDefaultConsent,
  trackEvent,
  trackPageView,
} from './utils/analytics';
import { buildWhatsAppUrl } from './config/siteConfig';

const ROUTE_TO_PATH: Record<Exclude<AppRoute, 'not-found'>, string> = {
  home: '/',
  contact: '/elaqe',
  privacy: '/gizlilik-siyaseti',
  terms: '/istifade-sertleri',
  'thank-you': '/tesekkur',
};

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');
  const currentRoute: AppRoute = resolveRouteFromPath(currentPath);

  const [villas, setVillas] = useState<Villa[]>(VILLAS);
  const [regions, setRegions] = useState<RegionSummaryResponse[]>(AZERBAIJAN_REGIONS);
  const [isLoadingVillas, setIsLoadingVillas] = useState<boolean>(true);
  const [selectedVilla, setSelectedVilla] = useState<Villa | null>(null);
  const [bookingVilla, setBookingVilla] = useState<Villa | null>(null);
  const [bookingCheckInDate, setBookingCheckInDate] = useState<string | undefined>(undefined);
  const [bookingCheckOutDate, setBookingCheckOutDate] = useState<string | undefined>(undefined);
  const [isBookingOpen, setIsBookingOpen] = useState<boolean>(false);

  // Thank-You page payload & Cookie settings trigger
  const [thankYouSummary, setThankYouSummary] = useState<ThankYouSummary | null>(null);
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState<boolean>(false);

  // Auth & User state
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => getSavedAuthSession().user);
  const [isAuthOpen, setIsAuthOpen] = useState<boolean>(false);
  const [authTab, setAuthTab] = useState<AuthModalTab>('login');
  const [authAccountType, setAuthAccountType] = useState<AccountTypeChoice>('Customer');

  // Guest / User Favorites
  const [guestFavoriteIds, setGuestFavoriteIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('bagevim_guest_favorites');
      return saved ? JSON.parse(saved) : ['qbl-01', 'bak-03'];
    } catch {
      return ['qbl-01', 'bak-03'];
    }
  });

  // Admin Panel, AI Concierge, Kupça Verifier & Villa Comparison states
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState<boolean>(false);
  const [isAiConciergeOpen, setIsAiConciergeOpen] = useState<boolean>(false);
  const [isKupcaVerifierOpen, setIsKupcaVerifierOpen] = useState<boolean>(false);
  const [compareVillas, setCompareVillas] = useState<Villa[]>([]);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState<boolean>(false);

  const [activeFilters, setActiveFilters] = useState<VillaFilters>({
    region: 'Bütün regionlar',
    type: 'Bütün növlər',
  });

  // Initialize consent-aware analytics once
  useEffect(() => {
    initializeAnalyticsWithDefaultConsent();
  }, []);

  // Listen to browser back/forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToRoute = useCallback((route: AppRoute) => {
    if (route === 'not-found') return;
    const nextPath = ROUTE_TO_PATH[route];
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setCurrentPath(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Dynamic Meta Title, Meta Description, Open Graph & Analytics page_view per page / active villa / region
  useEffect(() => {
    if (selectedVilla) {
      const villaMeta = {
        title: `${selectedVilla.title} (${selectedVilla.region}) — ${selectedVilla.price} ₼/${selectedVilla.period} | bagevim.az`,
        description: `${selectedVilla.location}. ${selectedVilla.bedrooms} yataq otağı, ${selectedVilla.capacity} nəfərlik, ${(selectedVilla.poolType || 'isidilən').toLowerCase()} hovuzlu, Kupça: ${selectedVilla.kupcaCode || 'təsdiqli'} bağ evi.`,
        path: `/?villa=${selectedVilla.id}`,
        image: selectedVilla.imageUrl,
        robots: 'index, follow',
        ogType: 'article' as const,
      };
      applyPageMeta(villaMeta);
      trackPageView(villaMeta.path, villaMeta.title);
      trackEvent('view_item', {
        item_id: selectedVilla.id,
        item_name: selectedVilla.title,
        region: selectedVilla.region,
        price: selectedVilla.price,
      });
      return;
    }

    if (currentRoute === 'home' && activeFilters.region && activeFilters.region !== 'Bütün regionlar') {
      const regionMeta = {
        title: `${activeFilters.region} Bağ Evləri və Hovuzlu Villalar | bagevim.az`,
        description: `${activeFilters.region} bölgəsində rəsmi kupçalı, isidilən hovuzlu ən yaxşı bağ evləri və villaların günlük və mövsümi onlayn bronu.`,
        path: '/',
        robots: 'index, follow',
        ogType: 'website' as const,
      };
      applyPageMeta(regionMeta);
      trackPageView(`/?region=${encodeURIComponent(activeFilters.region)}`, regionMeta.title);
      return;
    }

    const pageMeta = PAGE_META_MAP[currentRoute];
    applyPageMeta(pageMeta);
    trackPageView(currentPath, pageMeta.title);
  }, [currentRoute, currentPath, selectedVilla, activeFilters.region]);

  const refreshDataFromBackend = useCallback(async () => {
    setIsLoadingVillas(true);
    try {
      const [villasResult, regionsResult] = await Promise.all([
        fetchVillasFromApi(),
        fetchRegionsFromApi(),
      ]);
      setVillas(villasResult.villas);
      setRegions(regionsResult);
    } finally {
      setIsLoadingVillas(false);
    }
  }, []);

  useEffect(() => {
    refreshDataFromBackend();
  }, [refreshDataFromBackend]);

  // Gizli Admin URL marşrutu
  useEffect(() => {
    const checkSecretAdminRoute = () => {
      if (
        window.location.hash === '#admin' ||
        window.location.pathname === '/admin' ||
        window.location.search.includes('admin=1')
      ) {
        if (currentUser?.role === 'Admin') {
          setIsAdminPanelOpen(true);
        } else {
          setIsAuthOpen(true);
        }
      }
    };

    checkSecretAdminRoute();
    window.addEventListener('hashchange', checkSecretAdminRoute);
    return () => window.removeEventListener('hashchange', checkSecretAdminRoute);
  }, [currentUser]);

  // Birbaşa paylaşım linki ilə villa açılması (məs: /?villa=qbl-01)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedVillaId = params.get('villa');
    if (sharedVillaId && villas.length > 0) {
      const found = villas.find((v) => v.id.toLowerCase() === sharedVillaId.toLowerCase());
      if (found) {
        setSelectedVilla(found);
      }
    }
  }, [villas]);

  const handleNavigateSection = (id: string) => {
    if (currentRoute !== 'home') {
      navigateToRoute('home');
      setTimeout(() => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        }
      }, 120);
      return;
    }

    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOpenBookingForVilla = (villa?: Villa | null, checkIn?: string, checkOut?: string) => {
    setBookingVilla(villa ?? null);
    setBookingCheckInDate(checkIn);
    setBookingCheckOutDate(checkOut);
    setIsBookingOpen(true);
  };

  const handleOpenAuth = (accountType: AccountTypeChoice = 'Customer', tab: AuthModalTab = 'login') => {
    setAuthAccountType(accountType);
    setAuthTab(currentUser ? 'profile' : tab);
    setIsAuthOpen(true);
  };

  const handlePostListing = () => {
    if (currentUser?.role === 'Admin') {
      setIsAdminPanelOpen(true);
      return;
    }
    setAuthAccountType('Host');
    setAuthTab(currentUser ? 'profile' : 'login');
    setIsAuthOpen(true);
  };

  const handleToggleFavorite = async (villaId: string) => {
    if (currentUser) {
      const updatedIds = await toggleFavoriteVillaApi(villaId);
      setCurrentUser({ ...currentUser, favoriteVillaIds: updatedIds });
    } else {
      setGuestFavoriteIds((prev) => {
        const next = prev.includes(villaId) ? prev.filter((id) => id !== villaId) : [...prev, villaId];
        try {
          localStorage.setItem('bagevim_guest_favorites', JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  };

  const handleToggleCompare = (villa: Villa) => {
    setCompareVillas((prev) => {
      const exists = prev.some((v) => v.id === villa.id);
      if (exists) {
        return prev.filter((v) => v.id !== villa.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), villa];
      }
      return [...prev, villa];
    });
  };

  const handleCloseVillaModal = useCallback(() => {
    setSelectedVilla(null);
    if (window.location.search.includes('villa=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('villa');
      window.history.replaceState({}, '', url.pathname + url.search + url.hash);
    }
  }, []);

  const handleFlowComplete = (summary: ThankYouSummary) => {
    setThankYouSummary(summary);
    navigateToRoute('thank-you');
  };

  const activeFavoriteIds = currentUser ? currentUser.favoriteVillaIds || [] : guestFavoriteIds;

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans selection:bg-amber-500 selection:text-neutral-950">
      {/* Floating Translucent Oval Header */}
      <Header
        currentUser={currentUser}
        onOpenAuth={() => handleOpenAuth('Customer', currentUser ? 'profile' : 'login')}
        onPostListing={handlePostListing}
        onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
        onOpenAiConcierge={() => setIsAiConciergeOpen(true)}
        onOpenKupcaChecker={() => setIsKupcaVerifierOpen(true)}
        onNavigateSection={handleNavigateSection}
        onNavigateRoute={navigateToRoute}
      />

      {/* Main Content Area (Multi-page client routing + Custom 404) */}
      <main className="flex-1">
        {currentRoute === 'home' && (
          <>
            <HeroSection
              villas={villas}
              regions={regions}
              onSelectVilla={(villa) => setSelectedVilla(villa)}
              onFilterChange={(filters) => setActiveFilters(filters)}
              onOpenBooking={() => handleOpenBookingForVilla(null)}
              onOpenAiConcierge={() => setIsAiConciergeOpen(true)}
            />

            <AzerbaijanInteractiveMap
              villas={villas}
              selectedRegion={activeFilters.region || 'Bütün regionlar'}
              onSelectRegion={(region) => setActiveFilters((prev) => ({ ...prev, region }))}
              onSelectVilla={(villa) => setSelectedVilla(villa)}
              onOpenKupcaChecker={() => setIsKupcaVerifierOpen(true)}
            />

            <FeaturedVillas
              villas={villas}
              isLoading={isLoadingVillas}
              activeFilters={activeFilters}
              favoriteIds={activeFavoriteIds}
              compareIds={compareVillas.map((v) => v.id)}
              onSelectVilla={(villa) => setSelectedVilla(villa)}
              onFilterChange={(filters) => setActiveFilters(filters)}
              onToggleFavorite={handleToggleFavorite}
              onToggleCompare={handleToggleCompare}
              onOpenAiConcierge={() => setIsAiConciergeOpen(true)}
              onOpenKupcaChecker={() => setIsKupcaVerifierOpen(true)}
            />

            <AboutSection />
          </>
        )}

        {currentRoute === 'contact' && (
          <ContactPage
            onNavigateHome={() => navigateToRoute('home')}
            onNavigatePrivacy={() => navigateToRoute('privacy')}
            onSubmitted={handleFlowComplete}
          />
        )}

        {currentRoute === 'privacy' && (
          <PrivacyPolicyPage
            onNavigateHome={() => navigateToRoute('home')}
            onOpenCookieSettings={() => setCookieSettingsOpen(true)}
            onNavigateTerms={() => navigateToRoute('terms')}
          />
        )}

        {currentRoute === 'terms' && (
          <TermsOfUsePage
            onNavigateHome={() => navigateToRoute('home')}
            onNavigatePrivacy={() => navigateToRoute('privacy')}
            onNavigateContact={() => navigateToRoute('contact')}
          />
        )}

        {currentRoute === 'thank-you' && (
          <ThankYouPage
            summary={thankYouSummary}
            onNavigateHome={() => navigateToRoute('home')}
            onNavigateContact={() => navigateToRoute('contact')}
          />
        )}

        {currentRoute === 'not-found' && (
          <NotFoundPage
            requestedPath={currentPath}
            onNavigateHome={() => navigateToRoute('home')}
            onNavigateContact={() => navigateToRoute('contact')}
            onOpenBooking={() => handleOpenBookingForVilla(null)}
          />
        )}
      </main>

      {/* Floating Comparison Bar (lifted above sticky mobile CTA on small screens) */}
      {compareVillas.length > 0 && currentRoute === 'home' && (
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[94%] max-w-2xl rounded-full border border-amber-400/50 bg-neutral-900/95 px-4 sm:px-6 py-3 shadow-2xl backdrop-blur-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-400 text-neutral-950 font-bold shrink-0">
              <Scale className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <span className="text-xs font-extrabold text-white block truncate">
                {compareVillas.length} Bağ Evi Müqayisə Üçün Seçilib
              </span>
              <span className="text-[11px] text-neutral-400 block truncate">
                {compareVillas.map((v) => v.title).join(' · ')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCompareModalOpen(true)}
              className="rounded-full bg-amber-400 px-4 py-1.5 text-xs font-extrabold text-neutral-950 hover:bg-amber-300 cursor-pointer"
            >
              Müqayisə Et
            </button>
            <button
              type="button"
              onClick={() => setCompareVillas([])}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-800 text-neutral-400 hover:text-white cursor-pointer"
              title="Təmizlə"
              aria-label="Müqayisə siyahısını təmizlə"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Footer with Real Contact Info, Legal Links & Cookie Preferences */}
      <Footer
        onOpenBooking={() => handleOpenBookingForVilla(null)}
        onNavigateRoute={navigateToRoute}
        onOpenCookieSettings={() => setCookieSettingsOpen(true)}
      />

      {/* Sticky Mobile CTA Bar (< md) */}
      <MobileStickyCta onOpenBooking={() => handleOpenBookingForVilla(null)} />

      {/* Desktop Floating 24/7 WhatsApp Quick Concierge Button (>= md) */}
      <a
        href={buildWhatsAppUrl('Salam, bagevim.az saytından bağ evi seçimi üçün məsləhət almaq istəyirəm.')}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackEvent('cta_click', { location: 'desktop_floating', type: 'whatsapp' })}
        className="hidden md:flex fixed bottom-5 right-5 z-40 items-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white shadow-2xl shadow-emerald-600/35 hover:bg-emerald-500 hover:scale-105 transition-all"
        title="WhatsApp Canlı Dəstək"
      >
        <MessageCircle className="h-4 w-4" />
        <span>24/7 WhatsApp Dəstək</span>
      </a>

      {/* Floating 24/7 AI Chat Assistant Widget */}
      <AiChatWidget
        villas={villas}
        currentUser={currentUser}
        onSelectVilla={(villa) => setSelectedVilla(villa)}
        onBookVilla={(villa) => handleOpenBookingForVilla(villa)}
        onOpenKupcaChecker={() => setIsKupcaVerifierOpen(true)}
        onPostListing={handlePostListing}
        onOpenAuthCabinet={() => handleOpenAuth('Customer', currentUser ? 'profile' : 'login')}
        onOpenBookingReceipt={(booking) => {
          handleFlowComplete({
            type: 'booking',
            referenceCode: booking.id,
            customerName: booking.customerName,
            customerPhone: booking.customerPhoneFormatted || booking.customerPhone,
            customerEmail: booking.userEmail,
            villaTitle: booking.villaTitle || `${booking.region} Bağ Evi`,
            region: booking.region,
            checkInDate: booking.checkInDate,
            checkOutDate: booking.checkOutDate,
            nightsCount: booking.nightsCount,
            totalPriceAzn: booking.totalPriceAzn,
            depositAmountAzn: booking.depositAmountAzn,
            paymentMethod: booking.paymentMethod,
          });
        }}
        onNavigateContact={() => navigateToRoute('contact')}
      />

      {/* GDPR / Consent-Aware Cookie Banner */}
      <CookieBanner
        forceOpen={cookieSettingsOpen}
        onCloseForced={() => setCookieSettingsOpen(false)}
        onNavigatePrivacy={() => {
          setCookieSettingsOpen(false);
          navigateToRoute('privacy');
        }}
        onConsentSaved={(prefs) => {
          if (prefs.analytics) {
            trackPageView(currentPath, document.title);
          }
        }}
      />

      {/* Villa Details Modal */}
      <VillaModal
        villa={selectedVilla}
        allVillas={villas}
        currentUser={currentUser}
        onClose={handleCloseVillaModal}
        onSelectVilla={(v) => setSelectedVilla(v)}
        onVillaRated={refreshDataFromBackend}
        onBookVilla={(villa, checkIn, checkOut) => {
          handleCloseVillaModal();
          handleOpenBookingForVilla(villa, checkIn, checkOut);
        }}
      />

      {/* Quick Booking Modal -> Redirects to /tesekkur Thank-You Page on Success */}
      <BookingModal
        isOpen={isBookingOpen}
        initialVilla={bookingVilla}
        initialCheckInDate={bookingCheckInDate}
        initialCheckOutDate={bookingCheckOutDate}
        currentUser={currentUser}
        onClose={() => {
          setIsBookingOpen(false);
          setBookingVilla(null);
        }}
        onBookingSuccess={handleFlowComplete}
        onNavigateTerms={() => navigateToRoute('terms')}
        onNavigatePrivacy={() => navigateToRoute('privacy')}
      />

      {/* Dual Login & Personal Cabinets */}
      <AuthModal
        isOpen={isAuthOpen}
        initialTab={authTab}
        initialAccountType={authAccountType}
        currentUser={currentUser}
        allVillas={villas}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(user) => {
          setCurrentUser(user);
          if (user.role === 'Admin') {
            setIsAuthOpen(false);
            setIsAdminPanelOpen(true);
          }
        }}
        onLogout={() => {
          clearAuthSession();
          setCurrentUser(null);
        }}
        onVillasChanged={refreshDataFromBackend}
        onOpenAdminPanel={() => setIsAdminPanelOpen(true)}
        onSelectVilla={(villa) => setSelectedVilla(villa)}
      />

      {/* Admin Panel */}
      <AdminPanelModal
        isOpen={isAdminPanelOpen}
        currentUser={currentUser}
        villas={villas}
        onClose={() => setIsAdminPanelOpen(false)}
        onVillasChanged={refreshDataFromBackend}
      />

      {/* AI Smart Villa Concierge */}
      <AiSmartConciergeModal
        isOpen={isAiConciergeOpen}
        villas={villas}
        onClose={() => setIsAiConciergeOpen(false)}
        onSelectVilla={(villa) => setSelectedVilla(villa)}
        onBookVilla={(villa) => handleOpenBookingForVilla(villa)}
      />

      {/* Official Kupça Verifier */}
      <KupcaLiveVerifierModal
        isOpen={isKupcaVerifierOpen}
        villas={villas}
        onClose={() => setIsKupcaVerifierOpen(false)}
        onSelectVilla={(villa) => setSelectedVilla(villa)}
      />

      {/* Side-by-Side Villa Comparison Modal */}
      <VillaCompareModal
        isOpen={isCompareModalOpen}
        compareVillas={compareVillas}
        onClose={() => setIsCompareModalOpen(false)}
        onRemoveFromCompare={(id) => setCompareVillas((prev) => prev.filter((v) => v.id !== id))}
        onClearCompare={() => setCompareVillas([])}
        onSelectVilla={(villa) => setSelectedVilla(villa)}
        onBookVilla={(villa) => handleOpenBookingForVilla(villa)}
      />
    </div>
  );
}
