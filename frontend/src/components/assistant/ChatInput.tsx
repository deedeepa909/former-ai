import React, { useEffect, useState } from 'react';
import { Mic, MicOff, Send, Square, Volume2, VolumeX, X } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

interface ChatInputProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isThinking: boolean;
  isListening: boolean;
  isSpeaking: boolean;
  interimTranscript: string;
  voiceError: string | null;
  speechLocale: string;
  hasLastAssistantMessage: boolean;
  onStartListening: (onTranscript: (text: string) => void) => void;
  onStopListening: () => void;
  onReadLastAloud: () => void;
  onStopSpeaking: () => void;
  onClearVoiceError: () => void;
  autoStartVoice?: boolean;
  onConsumeAutoStartVoice?: () => void;
}

export const ChatInput: React.FC<ChatInputProps> = ({
  onSend,
  onStop,
  isThinking,
  isListening,
  isSpeaking,
  interimTranscript,
  voiceError,
  speechLocale,
  hasLastAssistantMessage,
  onStartListening,
  onStopListening,
  onReadLastAloud,
  onStopSpeaking,
  onClearVoiceError,
  autoStartVoice = false,
  onConsumeAutoStartVoice,
}) => {
  const [value, setValue] = useState('');
  const { t } = useLanguage();

  const appendRecognizedSpeech = (spoken: string) => {
    setValue((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken));
  };

  useEffect(() => {
    if (autoStartVoice) {
      onConsumeAutoStartVoice?.();
      onStartListening(appendRecognizedSpeech);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStartVoice]);

  const handleSubmit = () => {
    if (!value.trim() || isThinking) return;
    if (isListening) onStopListening();
    onSend(value);
    setValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const toggleMic = () => {
    if (isListening) {
      onStopListening();
    } else {
      onStartListening(appendRecognizedSpeech);
    }
  };

  return (
    <div className="border-t border-[#192C22]/8 bg-white/75 p-3 backdrop-blur-md">
      {voiceError && (
        <div
          role="alert"
          className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#F7C6C2] bg-[#FEF1F0] px-2.5 py-1.5 text-[11px] text-[#DC5B52]"
        >
          <span>{voiceError}</span>
          <button
            type="button"
            onClick={onClearVoiceError}
            aria-label="Dismiss voice error"
            className="shrink-0 rounded-full p-0.5 hover:bg-white/70"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {isListening && (
        <div
          role="status"
          aria-live="polite"
          className="mb-2 flex items-center justify-between gap-2 rounded-xl border border-[#C6E6D0] bg-[#EEF7F1] px-2.5 py-1.5 text-[11px] text-[#174D35]"
        >
          <div className="flex min-w-0 items-center gap-2">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#247A4B] opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#247A4B]" />
            </span>
            <span className="truncate font-semibold">
              {t('chat.listening')} ({speechLocale})
              {interimTranscript ? ` — "${interimTranscript}"` : ` · ${t('chat.speakNow')} ${speechLocale}`}
            </span>
          </div>
          <button
            type="button"
            onClick={onStopListening}
            className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#DC5B52] shadow-2xs hover:bg-[#FEF1F0]"
          >
            {t('chat.stopListening')}
          </button>
        </div>
      )}

      <div className="flex items-end gap-1.5 rounded-2xl border border-[#192C22]/12 bg-white/95 px-2.5 py-2 shadow-2xs focus-within:border-[#174D35]">
        <button
          type="button"
          onClick={toggleMic}
          title={isListening ? t('chat.stopListening') : t('chat.startListening')}
          aria-label={isListening ? t('chat.stopListening') : t('chat.startListening')}
          aria-pressed={isListening}
          className={`relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors ${
            isListening
              ? 'bg-[#DC5B52] text-white shadow-xs'
              : 'bg-[#EEF7F1] text-[#174D35] hover:bg-[#C6E6D0]/70'
          }`}
        >
          {isListening && (
            <span className="absolute inset-0 animate-ping rounded-full bg-[#DC5B52]/40" />
          )}
          {isListening ? (
            <MicOff className="relative h-3.5 w-3.5" />
          ) : (
            <Mic className="relative h-3.5 w-3.5" />
          )}
        </button>

        <label htmlFor="agripulse-chat-input" className="sr-only">
          {t('chat.title')}
        </label>
        <textarea
          id="agripulse-chat-input"
          rows={1}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('chat.placeholder')}
          className="max-h-24 flex-1 resize-none bg-transparent py-1 text-xs text-[#192C22] placeholder:text-[#65756B] focus:outline-none"
        />

        {(hasLastAssistantMessage || isSpeaking) && (
          <button
            type="button"
            onClick={isSpeaking ? onStopSpeaking : onReadLastAloud}
            title={isSpeaking ? t('chat.stopSpeaking') : t('chat.readAloud')}
            aria-label={isSpeaking ? t('chat.stopSpeaking') : t('chat.readAloud')}
            className={`flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors ${
              isSpeaking
                ? 'border-[#F7C6C2] bg-[#FEF1F0] text-[#DC5B52]'
                : 'border-[#192C22]/10 bg-[#FFF8ED] text-[#174D35] hover:bg-[#FFE2AD]/60'
            }`}
          >
            {isSpeaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          </button>
        )}

        {isThinking ? (
          <button
            type="button"
            onClick={onStop}
            aria-label={t('chat.stopGen')}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#DC5B52] text-white shadow-xs hover:opacity-90"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!value.trim()}
            aria-label={t('chat.send')}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#174D35] text-white shadow-xs hover:bg-[#103D29] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5 text-[#FFE2AD]" />
          </button>
        )}
      </div>
      <p className="mt-1.5 text-center text-[10px] text-[#65756B]">
        {t('chat.footerHint')}
      </p>
    </div>
  );
};
