import { useEffect, useRef, useState } from 'react';
import { getComponentById } from '../data/motorData.ts';
import {
  ChatMessage,
  MechanicContextPayload,
  VisualAction,
} from '../types/motolens.ts';
import { Send, Crosshair, Wrench, ShieldAlert, Loader2, Camera, X, Info } from 'lucide-react';
import { SafetyBanner } from './SafetyBanner.tsx';

interface ImageAttachment {
  dataUrl: string;
  base64: string;
  mimeType: string;
  fileName: string;
}

interface MechanicChatProps {
  messages: ChatMessage[];
  loading: boolean;
  context: MechanicContextPayload;
  onSendMessage: (text: string, image?: ImageAttachment) => void;
  onApplyVisualAction: (action: VisualAction) => void;
}

const QUICK_PROMPTS = [
  'Apa penyebab paling mungkin dari gejala ini?',
  'Bagaimana cara cek sendiri di rumah?',
  'Berapa estimasi biaya servis & suku cadang?',
  'Tunjukkan urutan bongkar komponen ini.',
];

async function compressImageFile(file: File): Promise<ImageAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({
          dataUrl,
          base64,
          mimeType: 'image/jpeg',
          fileName: file.name,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function MechanicChat({
  messages,
  loading,
  context,
  onSendMessage,
  onApplyVisualAction,
}: MechanicChatProps) {
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<ImageAttachment | null>(null);
  const [attachError, setAttachError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAttachError(null);
    if (!file.type.startsWith('image/')) {
      setAttachError('Pilih file foto (JPG, PNG, atau WebP).');
      return;
    }
    try {
      const compressed = await compressImageFile(file);
      setAttachment(compressed);
    } catch (err) {
      setAttachError(err instanceof Error ? err.message : 'Gagal memproses foto.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && !attachment) || loading) return;
    const msgText =
      trimmed || 'Analisa kondisi fisik komponen pada foto ini dan sebutkan potensi masalah serta estimasi biayanya.';
    const imgToSend = attachment ?? undefined;
    setInput('');
    setAttachment(null);
    setAttachError(null);
    onSendMessage(msgText, imgToSend);
  };

  const activeComp = getComponentById(context.component_id);

  return (
    <div className="flex flex-col h-full bg-[#0F172A]">
      {/* Locked Visual-to-Chat Context Strip */}
      <div className="px-4 py-2 bg-[#1E293B]/80 border-b border-[#334155]/80 text-xs flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0 truncate text-[#CBD5E1]">
          <span className="text-[#94A3B8]">Konteks:</span>{' '}
          <span className="font-semibold text-[#38BDF8]">
            {activeComp ? activeComp.shortName : 'Mesin'}
          </span>
          <span className="text-[#64748B]"> · {context.odometer_km.toLocaleString('id-ID')} km</span>
        </div>
        <span className="font-mono text-[11px] text-[#94A3B8] shrink-0">
          {context.audience_mode === 'mechanic' ? 'Mekanik' : 'Pemilik'} · {context.active_view_mode.replace('_', '-')}
        </span>
      </div>

      {/* Chat Messages Area */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const targetComp = msg.visualAction
            ? getComponentById(msg.visualAction.target_component)
            : undefined;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed ${
                  isUser
                    ? 'bg-[#38BDF8] text-[#0F172A] font-medium'
                    : msg.error
                    ? 'bg-[#7F1D1D]/40 border border-[#EF4444]/60 text-[#FECACA]'
                    : 'bg-[#1E293B] border border-[#334155] text-[#F8FAFC]'
                }`}
              >
                {msg.imageDataUrl && (
                  <img
                    src={msg.imageDataUrl}
                    alt="Foto komponen yang dikirim"
                    className="w-48 max-w-full rounded mb-2 border border-black/20 object-cover"
                  />
                )}
                <p className="whitespace-pre-wrap">{msg.text}</p>

                {!isUser && msg.safety && msg.safety.level !== 'NORMAL' && (
                  <div className="mt-2.5">
                    <SafetyBanner safety={msg.safety} compact={msg.safety.level === 'CAUTION'} />
                  </div>
                )}

                {!isUser && msg.visualAction && targetComp && (
                  <button
                    type="button"
                    onClick={() => onApplyVisualAction(msg.visualAction!)}
                    className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono bg-[#0F172A] border border-[#38BDF8]/60 text-[#38BDF8] hover:bg-[#38BDF8]/10 rounded cursor-pointer transition-colors"
                  >
                    <Crosshair className="w-3 h-3" />
                    Fokus visual: {targetComp.shortName}
                    {msg.visualAction.switch_mode && (
                      <span className="text-[#94A3B8]">
                        · {msg.visualAction.switch_mode.replace('_', '-')}
                      </span>
                    )}
                  </button>
                )}

                {!isUser && msg.repairGuide && (
                  <div className="mt-3 pt-3 border-t border-[#334155] space-y-2.5 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <p className="text-[#94A3B8]">Batas Servis Standar</p>
                        <p className="font-mono text-[#38BDF8] mt-0.5 tabular-nums">
                          {msg.repairGuide.service_limit}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#94A3B8]">Estimasi Biaya (IDR)</p>
                        <p className="font-mono text-[#F8FAFC] mt-0.5 tabular-nums">
                          {msg.repairGuide.estimated_cost_idr}
                        </p>
                      </div>
                    </div>

                    {msg.repairGuide.tools.length > 0 && (
                      <div>
                        <p className="text-[#94A3B8] inline-flex items-center gap-1 mb-1">
                          <Wrench className="w-3 h-3" /> Alat yang Dibutuhkan
                        </p>
                        <p className="text-[#CBD5E1]">
                          {msg.repairGuide.tools.join(' · ')}
                        </p>
                      </div>
                    )}

                    {msg.repairGuide.steps.length > 0 && (
                      <div>
                        <p className="text-[#94A3B8] mb-1">Langkah Pengerjaan</p>
                        <ol className="space-y-1 text-[#CBD5E1] list-decimal list-inside">
                          {msg.repairGuide.steps.map((step, i) => (
                            <li key={i} className="leading-relaxed">
                              {step}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {msg.repairGuide.difficulty && (
                      <p className="text-[11px] text-[#94A3B8]">
                        Tingkat kesulitan:{' '}
                        <span className="font-mono text-[#F8FAFC]">{msg.repairGuide.difficulty}</span>
                        {msg.repairGuide.escalation_required && (
                          <span className="text-[#FCA5A5]"> · Disarankan ke bengkel profesional</span>
                        )}
                      </p>
                    )}

                    {msg.repairGuide.safety_warning && (
                      <div className="p-2 rounded bg-[#F59E0B]/10 border border-[#F59E0B]/40 text-[#FDE68A] flex items-start gap-2">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#F59E0B]" />
                        <span>{msg.repairGuide.safety_warning}</span>
                      </div>
                    )}

                    {msg.repairGuide.verification_note && (
                      <p className="text-[10px] text-[#94A3B8] inline-flex items-start gap-1">
                        <Info className="w-3 h-3 shrink-0 mt-0.5 text-[#38BDF8]" />
                        <span>{msg.repairGuide.verification_note}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>
              <span className="text-[10px] font-mono text-[#64748B] mt-1 px-1">
                {isUser ? 'Anda' : 'AI Mekanik'} · {msg.timestamp}
              </span>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-[#94A3B8] py-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38BDF8]" />
            <span>AI Mekanik sedang menganalisa & menyiapkan fokus visual...</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Prompt Chips */}
      <div className="px-4 py-2 border-t border-[#334155]/60 flex gap-1.5 overflow-x-auto shrink-0">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={loading}
            onClick={() => onSendMessage(q)}
            className="px-2.5 py-1 text-[11px] text-[#CBD5E1] bg-[#1E293B] border border-[#334155] hover:border-[#38BDF8] hover:text-[#F8FAFC] rounded whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Image Preview Strip */}
      {(attachment || attachError) && (
        <div className="px-3 pt-2 bg-[#0F172A] border-t border-[#334155]/60 flex items-center gap-2.5 shrink-0">
          {attachment && (
            <div className="relative inline-flex items-center gap-2 bg-[#1E293B] border border-[#334155] rounded p-1.5 pr-7">
              <img
                src={attachment.dataUrl}
                alt="Pratinjau foto"
                className="w-10 h-10 object-cover rounded"
              />
              <div className="text-[11px] max-w-[180px] truncate text-[#CBD5E1]">
                {attachment.fileName}
              </div>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                aria-label="Hapus foto"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 text-[#94A3B8] hover:text-[#FCA5A5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {attachError && <p className="text-[11px] text-[#FCA5A5]">{attachError}</p>}
        </div>
      )}

      {/* Input Composer with Camera/Photo Upload */}
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-[#0F172A] border-t border-[#334155] flex items-center gap-2 shrink-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Unggah foto part (busi, V-belt, oli, soket)"
          aria-label="Unggah foto komponen"
          className="p-2.5 bg-[#1E293B] border border-[#334155] text-[#CBD5E1] hover:text-[#38BDF8] hover:border-[#38BDF8] rounded-md cursor-pointer transition-colors shrink-0"
        >
          <Camera className="w-4 h-4" />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            attachment
              ? 'Tambahkan catatan untuk foto ini...'
              : activeComp
              ? `Tanya soal ${activeComp.shortName} atau unggah foto...`
              : 'Tanya gejala atau unggah foto part...'
          }
          className="flex-1 px-3 py-2 text-sm bg-[#1E293B] border border-[#334155] rounded-md text-[#F8FAFC] placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
        />
        <button
          type="submit"
          disabled={loading || (!input.trim() && !attachment)}
          aria-label="Kirim pesan"
          className="p-2.5 bg-[#38BDF8] text-[#0F172A] hover:bg-[#7DD3FC] rounded-md disabled:opacity-40 cursor-pointer transition-colors shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
