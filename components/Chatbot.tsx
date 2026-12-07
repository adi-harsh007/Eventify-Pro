import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Send, Ticket } from 'lucide-react';
import { apiSendChatMessage } from '../apiService';
import { User } from '../types';

interface Message {
  role: 'user' | 'bot';
  text: string;
}

interface ChatbotProps {
  currentUser: User | null;
}

export default function Chatbot({ currentUser }: ChatbotProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: 'Hello! I am EventBot, your Eventify Pro assistant. How can I help you today?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [limitReached, setLimitReached] = useState(false);
  const [guestUsed, setGuestUsed] = useState(false);
  const [limitMessage, setLimitMessage] = useState('');
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const wasOpenRef = useRef(false);
  const navigate = useNavigate();

  const isGuestLocked = !currentUser && (limitReached || guestUsed);

  useEffect(() => {
    if (currentUser) {
      setGuestUsed(false);
      setLimitReached(false);
      setLimitMessage('');
    }
  }, [currentUser]);

  const scrollToBottom = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    messagesEndRef.current?.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      inputRef.current?.focus();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      fabRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    scrollToBottom();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [messages, isOpen]);

  const sendText = async (userText: string) => {
    if (!userText || isLoading || limitReached || isGuestLocked) return;
    const isRetryingFailed =
      Boolean(lastFailedText) &&
      messages.length >= 2 &&
      messages[messages.length - 1].role === 'bot' &&
      messages[messages.length - 2].role === 'user' &&
      messages[messages.length - 2].text === lastFailedText;
    const baseMessages = isRetryingFailed ? messages.slice(0, -2) : messages;
    setLastFailedText(null);
    const newHistory = [...baseMessages, { role: 'user' as const, text: userText }];
    setMessages(newHistory);
    setIsLoading(true);

    try {
      // Pass bounded recent-history window
      const MAX_HISTORY = 10;
      const historyToKeep = baseMessages.length > MAX_HISTORY ? [baseMessages[0], ...baseMessages.slice(-(MAX_HISTORY - 1))] : baseMessages;
      const trimmedHistory = historyToKeep.map(m => ({ role: m.role, text: m.text }));

      const res = await apiSendChatMessage(userText, trimmedHistory);
      setMessages([...newHistory, { role: 'bot', text: res.reply }]);
      if (!currentUser) {
        setGuestUsed(true);
      }
    } catch (err: any) {
      // Use structured flag for limitReached
      if (err.limitReached) {
        setLimitReached(true);
        setLimitMessage(err.message);
        setMessages([...newHistory, { role: 'bot', text: err.message }]);
      } else {
        setLastFailedText(userText);
        setInput(userText);
        setMessages([...newHistory, { role: 'bot', text: "I'm having trouble connecting right now. Please try again." }]);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || limitReached || isGuestLocked) return;
    const userText = input.trim();
    setInput('');
    await sendText(userText);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[600]">
      {/* Chat Window */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="EventBot assistant"
          className="mb-4 w-[calc(100vw-2rem)] sm:w-96 max-h-[calc(100dvh-2rem)] bg-card border border-white/15 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.65)] flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4"
        >
          {/* Header */}
          <div className="bg-popover/90 backdrop-blur border-b border-white/10 p-4 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center p-1 overflow-hidden">
                <img src="/eventbot_logo.svg" alt="" className="w-full h-full object-contain" />
              </div>
              <div>
                <h3 className="font-display font-bold text-white text-sm">EventBot</h3>
                <p className="text-xs text-amber-300/80">AI Campus Guide</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-slate-400 hover:text-white transition-colors rounded-xl cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages */}
          <div
            aria-live="polite"
            aria-relevant="additions"
            className="flex-1 min-h-0 p-4 overflow-y-auto max-h-[380px] space-y-4 bg-background/60"
          >
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white font-medium rounded-br-none shadow-md shadow-rose-500/20'
                      : 'bg-white/[0.07] border border-white/10 text-slate-200 rounded-bl-none'
                  }`}
                >
                  <span className="sr-only">{msg.role === 'user' ? 'You: ' : 'EventBot: '}</span>
                  {msg.text}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white/[0.07] border border-white/10 rounded-2xl rounded-bl-none px-4 py-3 flex space-x-2">
                  <div className="w-2 h-2 bg-amber-400/70 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-rose-400/70 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-cyan-400/70 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            {messages.length === 1 && !isLoading && !isGuestLocked && (
              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  'What events are coming up?',
                  'How do squad passes work?',
                  'Tell me about Mega Fest',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendText(prompt)}
                    className="min-h-[44px] rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs text-slate-200 hover:border-amber-400/50 hover:text-white transition-colors cursor-pointer text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 bg-popover/90 border-t border-white/10">
            {limitReached || isGuestLocked ? (
              <div className="text-center p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl space-y-2.5">
                <p className="text-xs text-rose-300 font-medium">
                  {limitMessage || (currentUser ? 'Message limit reached for this session.' : 'Guest preview used. Sign in to keep chatting with EventBot.')}
                </p>
                {!currentUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      navigate('/login');
                    }}
                    className="inline-flex items-center gap-1.5 min-h-[44px] rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-4 py-2 text-xs font-bold text-white hover:opacity-95 transition-opacity cursor-pointer"
                  >
                    <Ticket className="w-3.5 h-3.5" />
                    Sign In
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {!currentUser && (
                  <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                    <span>Guest preview: 1 free question</span>
                    {lastFailedText && (
                      <button
                        type="button"
                        onClick={() => { const t = lastFailedText; setInput(''); sendText(t); }}
                        className="min-h-[44px] inline-flex items-center px-2 font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                      >
                        Retry last
                      </button>
                    )}
                  </div>
                )}
                {currentUser && lastFailedText && (
                  <div className="flex justify-end px-1">
                    <button
                      type="button"
                      onClick={() => { const t = lastFailedText; setInput(''); sendText(t); }}
                      className="min-h-[44px] inline-flex items-center px-2 text-xs font-semibold text-amber-300 hover:text-amber-200 cursor-pointer"
                    >
                      Retry last
                    </button>
                  </div>
                )}
                <form onSubmit={handleSubmit} className="flex relative items-center">
                  <input
                    ref={inputRef}
                    type="text"
                    value={input}
                    onChange={(e) => {
                      setLastFailedText(null);
                      setInput(e.target.value);
                    }}
                    placeholder={currentUser ? "Ask something..." : "Ask a question..."}
                    aria-label="Message EventBot"
                    className="w-full min-h-[44px] bg-background/80 border border-white/10 rounded-full py-2.5 pl-4 pr-14 text-sm text-white placeholder-slate-400 focus:border-amber-400/60 transition-colors"
                    disabled={isLoading || limitReached || isGuestLocked}
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading || limitReached || isGuestLocked}
                    aria-label="Send message"
                    className="absolute right-0.5 w-11 h-11 flex items-center justify-center rounded-full bg-gradient-to-r from-rose-500 to-amber-500 text-white disabled:opacity-45 transition-opacity cursor-pointer"
                  >
                    <Send className="w-4 h-4 ml-0.5" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Action Button */}
      {!isOpen && (
        <button
          ref={fabRef}
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open EventBot assistant"
          className="w-25 h-25 flex items-center justify-center hover:scale-110 active:scale-95 transition-transform drop-shadow-2xl cursor-pointer rounded-full"
        >
          <img src="/eventbot_logo.svg" alt="" className="w-full h-full object-contain" />
        </button>
      )}
    </div>
  );
}
