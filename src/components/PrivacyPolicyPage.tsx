import React from 'react';
import { ShieldCheck, ArrowLeft, Cookie, Mail, Lock, Database, UserCheck } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';

interface PrivacyPolicyPageProps {
  onNavigateHome: () => void;
  onOpenCookieSettings: () => void;
  onNavigateTerms: () => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({
  onNavigateHome,
  onOpenCookieSettings,
  onNavigateTerms,
}) => {
  return (
    <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 pt-32 pb-24 sm:pt-40">
      <div className="rounded-[2.5rem] border border-white/15 bg-gradient-to-b from-neutral-900/90 via-neutral-950 to-neutral-900/90 p-6 sm:p-12 shadow-2xl">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:underline cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Ana səhifəyə qayıt</span>
        </button>

        <div className="mt-5 flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 border border-amber-400/35 text-amber-400 shrink-0">
            <ShieldCheck className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-white">Gizlilik Siyasəti</h1>
            <p className="text-xs text-neutral-400 mt-1">
              Son yenilənmə: {SITE_CONFIG.legal.lastUpdated} · {SITE_CONFIG.brandName}
            </p>
          </div>
        </div>

        <p className="mt-6 text-sm text-neutral-300 leading-relaxed">
          {SITE_CONFIG.legal.companyName} olaraq istifadəçilərimizin fərdi məlumatlarının təhlükəsizliyinə
          və məxfiliyinə yüksək önəm veririk. Bu Gizlilik Siyasəti Azərbaycan Respublikasının{' '}
          <strong className="text-white">“Fərdi məlumatlar haqqında” Qanunu</strong>na və beynəlxalq
          məlumat mühafizəsi prinsiplərinə uyğun olaraq hazırlanmışdır.
        </p>

        <div className="mt-8 space-y-6 text-sm text-neutral-300 leading-relaxed">
          <section className="rounded-2xl border border-white/10 bg-neutral-900/60 p-5 space-y-2.5">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Database className="h-4 w-4 text-amber-400" />
              <span>1. Topladığımız Məlumatlar</span>
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-neutral-300">
              <li>
                <strong className="text-white">Qeydiyyat və Hesab Məlumatları:</strong> Ad, soyad, e-poçt ünvanı
                və Azərbaycan mobil nömrəsi (+994 standartı).
              </li>
              <li>
                <strong className="text-white">Bron və Əlaqə Məlumatları:</strong> Seçilmiş bağ evi, giriş-çıxış
                tarixləri, qonaq sayı, ödəniş üsulu seçimi və əlavə qeydlər.
              </li>
              <li>
                <strong className="text-white">Ev Sahibi Təsdiqləmə Məlumatları:</strong> Daşınmaz əmlakın rəsmi
                çıxarış (Kupça) reyestr kodu və əmlakın xüsusiyyətləri.
              </li>
              <li>
                <strong className="text-white">Texniki və Analitika Məlumatları:</strong> Yalnız çerez razılığınız
                olduğu halda ziyarət statistikası (Google Analytics) və cihaz növü.
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-white/10 bg-neutral-900/60 p-5 space-y-2.5">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Lock className="h-4 w-4 text-emerald-400" />
              <span>2. Məlumatların Təhlükəsizliyi və Saxlanması</span>
            </h2>
            <p className="text-xs sm:text-sm">
              Bütün istifadəçi şifrələri <code className="text-amber-300">PBKDF2-HMAC-SHA256</code> (100,000
              iterasiya + fərdi salt) alqoritmi ilə şifrələnir, sessiyalar isə imzalı{' '}
              <code className="text-amber-300">JWT Bearer</code> tokenləri ilə qorunur. Məlumatlarınız üçüncü
              tərəflərə satılmır və yalnız bron prosesinin icrası üçün əlaqədar ev sahibi ilə paylaşılır.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-neutral-900/60 p-5 space-y-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Cookie className="h-4 w-4 text-amber-400" />
              <span>3. Çerezlər (Cookies) və Analitika</span>
            </h2>
            <p className="text-xs sm:text-sm">
              Platforma əsas funksiyaların (giriş sessiyası, seçilmiş bağ evləri, çerez tənzimləmələri)
              işləməsi üçün zəruri çerezlərdən istifadə edir. Analitika və marketinq çerezləri yalnız sizin
              açıq razılığınızdan sonra aktivləşdirilir.
            </p>
            <button
              type="button"
              onClick={onOpenCookieSettings}
              className="inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-amber-400/15 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/25 transition-colors cursor-pointer"
            >
              <Cookie className="h-3.5 w-3.5" />
              <span>Çerez Tənzimləmələrini Yenilə</span>
            </button>
          </section>

          <section className="rounded-2xl border border-white/10 bg-neutral-900/60 p-5 space-y-2.5">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-emerald-400" />
              <span>4. İstifadəçi Hüquqları</span>
            </h2>
            <p className="text-xs sm:text-sm">
              Siz istənilən vaxt haqqınızda saxlanılan fərdi məlumatlarla tanış olmaq, onları düzəltmək,
              analitika razılığını geri götürmək və ya hesabınızın tam silinməsini tələb etmək hüququna
              maliksiniz.
            </p>
          </section>

          <section className="rounded-2xl border border-amber-400/25 bg-amber-400/5 p-5 space-y-2">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Mail className="h-4 w-4 text-amber-400" />
              <span>5. Məxfilik Üzrə Əlaqə</span>
            </h2>
            <p className="text-xs sm:text-sm">
              Gizlilik siyasəti ilə bağlı suallarınız üçün{' '}
              <a
                href={`mailto:${SITE_CONFIG.contact.email}`}
                className="font-semibold text-amber-400 hover:underline"
              >
                {SITE_CONFIG.contact.email}
              </a>{' '}
              ünvanına yaza və ya{' '}
              <a
                href={`tel:${SITE_CONFIG.contact.phoneHref}`}
                className="font-semibold text-amber-400 hover:underline"
              >
                {SITE_CONFIG.contact.phoneDisplay}
              </a>{' '}
              nömrəsi ilə əlaqə saxlaya bilərsiniz.
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs">
          <button
            type="button"
            onClick={onNavigateTerms}
            className="text-amber-400 font-semibold hover:underline cursor-pointer"
          >
            İstifadə Şərtlərini Oxu →
          </button>
          <button
            type="button"
            onClick={onNavigateHome}
            className="rounded-full bg-white/10 px-4 py-2 font-semibold text-white hover:bg-amber-400 hover:text-neutral-950 transition-colors cursor-pointer"
          >
            Bağ Evlərinə Qayıt
          </button>
        </div>
      </div>
    </article>
  );
};
