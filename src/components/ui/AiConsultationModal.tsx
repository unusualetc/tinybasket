import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Sparkles, MessageCircle, ArrowRight, User, Loader2 } from 'lucide-react';
import { getWhatsAppCheckoutUrl } from '../../lib/utils';
import { WhatsAppIcon } from './Icons';
import { Doodle } from './Doodle';

interface AiConsultationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (href: string) => void;
}

interface ChatMessage {
  id: string;
  sender: 'mama' | 'konselor';
  text: string;
  time: string;
}

const QUICK_PROMPTS = [
  'Varian apa yang paling bagus buat booster BB?',
  'Anak 7 bulan lagi GTM parah, solusinya apa?',
  'Kremesan bisa tahan berapa lama setelah dibuka?',
  'Bagaimana cara mengenalkan tekstur kremesan ke bayi 6 bulan?',
  'Apa bedanya Kremesan Bayi dan Abon Bayi Teman Mama?',
];

const renderFormattedMessage = (rawText: string, isUser: boolean) => {
  if (isUser) {
    return <span className="whitespace-pre-line text-white">{rawText}</span>;
  }

  // Split into paragraphs / lines
  const lines = rawText.split('\n');

  return (
    <div className="space-y-2 text-xs sm:text-sm leading-relaxed text-[#4A2525]">
      {lines.map((line, lineIdx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={lineIdx} className="h-1.5" />;
        }

        // Check if line is a numbered item e.g. "1. " or "2. "
        const numMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
        // Check if line is a bullet item e.g. "- " or "* " or "• "
        const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);

        const content = numMatch ? numMatch[2] : bulletMatch ? bulletMatch[1] : trimmed;

        // Parse inline **bold** and *italic*
        const parts: React.ReactNode[] = [];
        const regex = /(\*\*([^*]+)\*\*|\*([^*]+)\*)/g;
        let lastIndex = 0;
        let match: RegExpExecArray | null;

        while ((match = regex.exec(content)) !== null) {
          if (match.index > lastIndex) {
            parts.push(content.substring(lastIndex, match.index));
          }
          if (match[2]) {
            // **bold**
            parts.push(
              <strong key={match.index} className="font-bold text-[#6B1F2B]">
                {match[2]}
              </strong>
            );
          } else if (match[3]) {
            // *italic*
            parts.push(
              <em key={match.index} className="italic text-[#4A2525]">
                {match[3]}
              </em>
            );
          }
          lastIndex = regex.lastIndex;
        }
        if (lastIndex < content.length) {
          parts.push(content.substring(lastIndex));
        }

        if (numMatch) {
          return (
            <div key={lineIdx} className="flex items-start gap-2 pl-0.5">
              <span className="shrink-0 w-4.5 h-4.5 rounded-full bg-[#FCC4C4]/70 text-[#6B1F2B] text-[10px] font-bold flex items-center justify-center mt-0.5">
                {numMatch[1]}
              </span>
              <div className="flex-1">{parts}</div>
            </div>
          );
        }

        if (bulletMatch) {
          return (
            <div key={lineIdx} className="flex items-start gap-2 pl-0.5">
              <span className="shrink-0 w-1.5 h-1.5 rounded-full bg-[#D9008B] mt-2" />
              <div className="flex-1">{parts}</div>
            </div>
          );
        }

        return (
          <p key={lineIdx} className="leading-relaxed">
            {parts}
          </p>
        );
      })}
    </div>
  );
};

export const AiConsultationModal: React.FC<AiConsultationModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'konselor',
      text: 'Halo Mama! Saya Konselor Nutrisi & MPASI Teman Mama. Ada yang sedang membingungkan seputar selera makan si kecil, kenaikan berat badan, atau pilihan varian MPASI hari ini?',
      time: 'Baru saja',
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSend = async (messageToSend?: string) => {
    const text = (messageToSend || inputText).trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'mama',
      text,
      time: 'Baru saja',
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!messageToSend) {
      setInputText('');
    }
    setLoading(true);

    try {
      const res = await fetch('/api/consultation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: text }),
      });

      if (!res.ok) {
        throw new Error('Gagal menghubungi konselor');
      }

      const data = await res.json();
      const replyText = data.reply || 'Mohon maaf Mama, terjadi gangguan sesaat. Mama bisa konsultasi langsung via WhatsApp ya!';

      setMessages((prev) => [
        ...prev,
        {
          id: `reply-${Date.now()}`,
          sender: 'konselor',
          text: replyText,
          time: 'Baru saja',
        },
      ]);
    } catch {
      const lower = text.toLowerCase();
      let fallbackText = 'Halo Mama! Jika si kecil sedang mengalami fase sulit makan (GTM) atau butuh tambahan asupan gizi, taburkan 1 sdt Kremesan Hati Ayam atau Abon Ayam Kampung di atas bubur hangat untuk menggugah selera. Mama juga bisa langsung klik tombol WhatsApp di bawah untuk berdiskusi dengan tim Mama Care!';
      if (lower.includes('bb') || lower.includes('berat')) {
        fallbackText = 'Halo Mama! Untuk booster berat badan si kecil, kami sangat menyarankan varian Kremesan Daging Sapi & Otak Sapi yang kaya kalori sehat dari kaldu sumsum serta lemak esensial untuk tumbuh kembang optimal. Tim Mama Care juga siap mendampingi via WhatsApp di bawah ya!';
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'konselor',
          text: fallbackText,
          time: 'Baru saja',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const whatsappConsultationUrl = getWhatsAppCheckoutUrl(
    encodeURIComponent('Halo Mama Care Teman Mama, saya ingin konsultasi seputar MPASI si kecil...')
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Konsultasi MPASI Cerdas Teman Mama"
      className="fixed inset-0 z-50 bg-[#4A2525]/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#FFFDF8] rounded-3xl shadow-2xl border-2 border-[#6B1F2B]/15 overflow-hidden flex flex-col h-[600px] max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#FFF7E8] px-5 py-4 border-b border-[#4A2525]/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-[#FCC4C4] border-2 border-[#D9008B] flex items-center justify-center text-[#D9008B]">
                <Sparkles className="w-5 h-5" />
              </div>
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-[#25D366] rounded-full border-2 border-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-display text-base font-bold text-[#6B1F2B] leading-tight">
                  Konselor MPASI Teman Mama
                </h2>
                <span className="text-[10px] bg-[#D9008B] text-white px-1.5 py-0.2 rounded font-bold">
                  AI + IDAI
                </span>
              </div>
              <p className="text-[11px] text-[#2E7D32] font-semibold">
                Online · Siap Temani Perjalanan Makan Si Kecil
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup konsultasi"
            className="w-8 h-8 rounded-full bg-white flex items-center justify-center text-[#4A2525] hover:bg-[#FCC4C4] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Message Log */}
        <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-3.5 bg-[#FFFDF8]">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex items-start gap-2.5 ${
                m.sender === 'mama' ? 'flex-row-reverse' : 'flex-row'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                  m.sender === 'mama'
                    ? 'bg-[#FFD84D] text-[#4A2525]'
                    : 'bg-[#FCC4C4] text-[#D9008B]'
                }`}
              >
                {m.sender === 'mama' ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              </div>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                  m.sender === 'mama'
                    ? 'bg-[#6B1F2B] text-white rounded-tr-xs'
                    : 'bg-[#FFF7E8] text-[#4A2525] border border-[#4A2525]/10 rounded-tl-xs shadow-xs'
                }`}
              >
                {renderFormattedMessage(m.text, m.sender === 'mama')}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2.5 text-xs text-[#4A2525]/70 py-2">
              <div className="w-7 h-7 rounded-full bg-[#FCC4C4] text-[#D9008B] flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
              <span className="italic">Konselor sedang mengetik jawaban untuk Mama...</span>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Suggestion Chips */}
        <div className="px-4 py-2 bg-[#FFF7E8]/70 border-t border-[#4A2525]/8 overflow-x-auto whitespace-nowrap scrollbar-none flex gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleSend(prompt)}
              disabled={loading}
              className="text-[11px] font-semibold bg-white hover:bg-[#FFD84D]/40 text-[#4A2525] px-3 py-1.5 rounded-full border border-[#4A2525]/12 transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-3 sm:p-4 bg-white border-t border-[#4A2525]/10 shrink-0">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Tulis pertanyaan seputar MPASI / varian..."
              disabled={loading}
              className="flex-1 py-2.5 px-4 bg-[#FFF7E8] border border-[#4A2525]/15 rounded-2xl text-xs sm:text-sm text-[#4A2525] placeholder:text-[#4A2525]/50 focus:outline-[#D9008B]"
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              aria-label="Kirim pertanyaan"
              className="w-10 h-10 rounded-2xl bg-[#D9008B] hover:bg-[#b50074] text-white flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>

          {/* Fallback to WhatsApp link */}
          <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#4A2525]/75">
            <span>Ingin bicara dengan tim admin manusia?</span>
            <a
              href={whatsappConsultationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-[#25D366] hover:underline"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span>WhatsApp Mama Care</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
