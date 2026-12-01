import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  X,
  Send,
  Loader2,
  Trash2,
  Eye,
  CalendarCheck,
  MapPin,
  Users,
  Bot,
  ArrowUpRight,
} from 'lucide-react';
import { Villa } from '../data/villas';
import { BookingResponse, UserProfile } from '../services/api';
import {
  askBagevimAiChat,
  ChatMessage,
  ChatQuickAction,
  isGeminiLiveEnabled,
} from '../services/aiChat';
import { formatAzn } from '../utils/ticker';
import { getOptimizedImageUrl } from '../utils/imageOptimizer';
import { buildWhatsAppUrl } from '../config/siteConfig';
import { trackEvent } from '../utils/analytics';

interface AiChatWidgetProps {
  villas: Villa[];
  currentUser?: UserProfile | null;
  onSelectVilla: (villa: Villa) => void;
  onBookVilla: (villa?: Villa | null) => void;
  onOpenKupcaChecker: () => void;
  onPostListing: () => void;
  onOpenAuthCabinet: () => void;
  onOpenBookingReceipt: (booking: BookingResponse) => void;
  onNavigateContact: () => void;
}

const STARTER_QUESTIONS = [
  'Qəbələdə isidilən hovuzlu evlər',
  'Bron kağızım gəlmədi, necə tapım?',
  '250 ₼-dək sərfəli villalar',
  'Giriş-çıxış saatları və ləğvetmə',
];

const INITIAL_WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  role: 'assistant',
  text:
    'Salam! 👋 Mən bagevim.az 24/7 AI köməkçisiyəm.\n' +
    'Ev seçimi, bron qəbzi, tarix dəyişikliyi, ödəniş/beh, Kupça yoxlaması, şifrə/kod, səyahət məsləhəti və ya şikayət — istənilən mövzuda sualınızı yaza bilərsiniz.',
  source: 'local',
  timestamp: new Date().toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' }),
};

function renderFormattedChatText(text: string): React.ReactNode {
  const segments = text.split(/(\*\*[^*]+\*\*)/g);
  return segments.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-bold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const AiChatWidget: React.FC<AiChatWidgetProps> = ({
  villas,
  currentUser,
  onSelectVilla,
  onBookVilla,
  onOpenKupcaChecker,
  onPostListing,
  onOpenAuthCabinet,
  onOpenBookingReceipt,
  onNavigateContact,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);

  const geminiLive = isGeminiLiveEnabled();
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, messages, isThinking]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen]);

  const handleQuickAction = (action: ChatQuickAction) => {
    if (action.type === 'booking') {
      setIsOpen(false);
      onBookVilla(null);
    } else if (action.type === 'kupca') {
      setIsOpen(false);
      onOpenKupcaChecker();
    } else if (action.type === 'post-listing') {
      setIsOpen(false);
      onPostListing();
    } else if (action.type === 'auth-cabinet') {
      setIsOpen(false);
      onOpenAuthCabinet();
    } else if (action.type === 'open-receipt' && action.booking) {
      setIsOpen(false);
      onOpenBookingReceipt(action.booking);
    } else if (action.type === 'contact') {
      setIsOpen(false);
      onNavigateContact();
    } else if (action.type === 'whatsapp') {
      window.open(
        buildWhatsAppUrl(
          action.whatsappPrefill ||
            'Salam, bagevim.az AI chat bölməsindən yönləndirildim. Kömək almaq istəyirəm.'
        ),
        '_blank',
        'noopener,noreferrer'
      );
    }
  };

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isThinking) return;

    const nowTime = new Date().toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: nowTime,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsThinking(true);

    trackEvent('ai_chat_message', { query_length: trimmed.length });

    try {
      const reply = await askBagevimAiChat(trimmed, nextHistory, villas, currentUser);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: reply.text,
        villas: reply.villas,
        quickAction: reply.quickAction,
        secondaryAction: reply.secondaryAction,
        source: reply.source,
        timestamp: new Date().toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuestion(input);
  };

  const handleResetChat = () => {
    setMessages([
      {
        ...INITIAL_WELCOME_MESSAGE,
        id: `welcome-${Date.now()}`,
        timestamp: new Date().toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            trackEvent('cta_click', { location: 'floating_widget', type: 'open_ai_chat' });
          }}
          aria-label="AI Köməkçi Çatını Aç"
          title="AI Köməkçi — İstənilən sualınızı cavablandırır"
          className="fixed bottom-20 right-4 md:bottom-20 md:right-5 z-40 group flex items-center gap-2 rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-500 px-3.5 md:px-4 py-3 text-xs font-extrabold text-neutral-950 shadow-[0_12px_35px_rgba(245,158,11,0.4)] hover:brightness-110 hover:scale-105 active:scale-95 transition-all cursor-pointer"
        >
          <span className="relative flex h-4 w-4 items-center justify-center">
            <Sparkles className="h-4 w-4" />
            <span className="absolute -right-1 -top-1 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-neutral-950 opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-700" />
            </span>
          </span>
          <span>AI Çat</span>
        </button>
      )}

      {isOpen && (
        <div
          role="dialog"
          aria-label="bagevim.az AI Köməkçi Çat"
          className="fixed bottom-20 right-3 left-3 sm:left-auto sm:right-5 md:bottom-6 md:right-5 z-[65] flex h-[74vh] max-h-[600px] sm:w-[420px] flex-col overflow-hidden rounded-[2rem] border border-amber-400/35 bg-neutral-950/98 shadow-[0_25px_70px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
        >
          {/* Chat Header */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-gradient-to-r from-neutral-900 via-neutral-950 to-neutral-900 px-4 py-3.5 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-neutral-950 shadow-md shadow-amber-500/25">
                <Bot className="h-5 w-5" />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-neutral-950 bg-emerald-400" />
              </span>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-white truncate">bagevim.az AI Köməkçi</h3>
                <p className="text-[11px] text-emerald-400 font-semibold truncate">
                  {geminiLive ? 'Gemini AI · Canlı 24/7 Dəstək' : 'Onlayn · 24/7 Ağıllı Dəstək'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                title="Söhbəti təmizlə"
                aria-label="Söhbəti təmizlə"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800/90 text-neutral-400 hover:bg-neutral-700 hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Bağla (ESC)"
                aria-label="Çatı bağla"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-neutral-800 text-neutral-200 hover:bg-amber-400 hover:text-neutral-950 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-4 space-y-3.5">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                      isUser
                        ? 'rounded-br-sm bg-gradient-to-r from-amber-400 to-amber-500 text-neutral-950 font-semibold shadow-md'
                        : 'rounded-bl-sm border border-white/10 bg-neutral-900/95 text-neutral-200'
                    }`}
                  >
                    {isUser ? msg.text : renderFormattedChatText(msg.text)}
                  </div>

                  {/* Interactive Villa Recommendation Cards */}
                  {!isUser && msg.villas && msg.villas.length > 0 && (
                    <div className="mt-2 w-full max-w-[95%] space-y-2">
                      {msg.villas.map((villa) => (
                        <div
                          key={villa.id}
                          className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-neutral-900/95 p-2 hover:border-amber-400/50 transition-colors"
                        >
                          <img
                            src={getOptimizedImageUrl(villa.imageUrl, 180, 70)}
                            alt={`${villa.title} — ${villa.region} bağ evi`}
                            loading="lazy"
                            decoding="async"
                            className="h-14 w-16 rounded-xl object-cover shrink-0 border border-white/10"
                          />
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-bold text-white truncate">{villa.title}</h4>
                            <p className="text-[10px] text-neutral-400 flex items-center gap-1.5 mt-0.5 truncate">
                              <span className="inline-flex items-center gap-0.5 text-amber-300 font-semibold">
                                <MapPin className="h-2.5 w-2.5" />
                                {villa.region}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-0.5">
                                <Users className="h-2.5 w-2.5" />
                                {villa.capacity} nəfər
                              </span>
                            </p>
                            <div className="mt-1 flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-amber-400">
                                {formatAzn(villa.price)}/{villa.period}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsOpen(false);
                                    onSelectVilla(villa);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-white/20 cursor-pointer"
                                >
                                  <Eye className="h-2.5 w-2.5" />
                                  <span>Bax</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsOpen(false);
                                    onBookVilla(villa);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold text-neutral-950 hover:bg-amber-300 cursor-pointer"
                                >
                                  <CalendarCheck className="h-2.5 w-2.5" />
                                  <span>Bron</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Contextual Quick Action Buttons */}
                  {!isUser && (msg.quickAction || msg.secondaryAction) && (
                    <div className="mt-2 flex flex-wrap gap-1.5 max-w-[95%]">
                      {msg.quickAction && (
                        <button
                          type="button"
                          onClick={() => handleQuickAction(msg.quickAction!)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-400/15 px-3.5 py-1.5 text-[11px] font-bold text-amber-300 hover:bg-amber-400 hover:text-neutral-950 transition-colors cursor-pointer"
                        >
                          <span>{msg.quickAction.label}</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {msg.secondaryAction && (
                        <button
                          type="button"
                          onClick={() => handleQuickAction(msg.secondaryAction!)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-neutral-900 px-3 py-1.5 text-[11px] font-semibold text-neutral-200 hover:border-emerald-400/50 hover:text-emerald-300 transition-colors cursor-pointer"
                        >
                          <span>{msg.secondaryAction.label}</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  )}

                  <span className="mt-1 px-1 text-[10px] text-neutral-500">{msg.timestamp}</span>
                </div>
              );
            })}

            {isThinking && (
              <div className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-white/10 bg-neutral-900 px-3.5 py-2.5 text-xs text-neutral-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                  <span>Cavab hazırlanır...</span>
                </div>
              </div>
            )}

            {messages.length === 1 && !isThinking && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendQuestion(q)}
                    className="rounded-full border border-white/15 bg-neutral-900/90 px-3 py-1.5 text-[11px] font-medium text-neutral-300 hover:border-amber-400/50 hover:text-amber-300 transition-colors cursor-pointer text-left"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-white/10 bg-neutral-900/80 p-3 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isThinking}
              placeholder="İstənilən sualınızı və ya probleminizi yazın..."
              aria-label="AI köməkçiyə sual yazın"
              className="flex-1 rounded-full border border-white/15 bg-neutral-950 px-4 py-2.5 text-xs text-white placeholder:text-neutral-500 focus:border-amber-400 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isThinking || !input.trim()}
              aria-label="Mesajı göndər"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-neutral-950 shadow-md shadow-amber-500/20 hover:brightness-110 active:scale-95 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isThinking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </form>
        </div>
      )}
    </>
  );
};
