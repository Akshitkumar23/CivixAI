'use client';

import { useState, useRef, useEffect } from 'react';
import { Bot, MessageCircle, Send, User, Loader2, Sparkles, X } from 'lucide-react';
import { getChatbotResponse } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ReadAloudButton } from '@/components/voice/ReadAloudButton';
import { WisprFlowGuideModal } from '@/components/voice/WisprFlowGuideModal';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { motion, AnimatePresence } from 'framer-motion';
import Magnetic from './Magnetic';
import Link from 'next/link';

type Message = {
  id: number;
  role: 'user' | 'bot';
  text: string;
  redirectUrl?: string;
};

export default function Chatbot({ context }: { context?: any[] }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length) {
      setTimeout(() => {
        const viewport = scrollAreaRef.current?.querySelector('div[data-radix-scroll-area-viewport]');
        if (viewport) {
          viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' });
        }
      }, 100);
    }
  }, [messages]);

  const sendQuery = async (queryText: string) => {
    if (!queryText.trim()) return;
    const userMessage: Message = { id: Date.now(), role: 'user', text: queryText };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const contextStr = context ? JSON.stringify(context) : '[]';
      const botResponse = await getChatbotResponse(queryText, contextStr);

      let text = typeof botResponse === 'string' ? (botResponse as any) : botResponse.answer;
      let redirectUrl = typeof botResponse === 'object' && botResponse !== null ? botResponse.redirectUrl : undefined;

      const botMessage: Message = { id: Date.now() + 1, role: 'bot', text: text, redirectUrl: redirectUrl };
      setMessages((prev) => [...prev, botMessage]);
    } catch (error) {
      const errorMessage: Message = { id: Date.now() + 1, role: 'bot', text: "Maaf kijiye, abhi server se judne mein takleef ho rahi hai. Kripya thodi der baad koshish karein." };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const handleVoiceEvent = (e: Event) => {
      const customEvent = e as CustomEvent<{ query: string }>;
      if (customEvent.detail?.query) {
        setIsOpen(true);
        sendQuery(customEvent.detail.query);
      }
    };
    window.addEventListener('civix:open-voice-chat', handleVoiceEvent as EventListener);
    return () => window.removeEventListener('civix:open-voice-chat', handleVoiceEvent as EventListener);
  }, [context]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;
    await sendQuery(input);
  };

  return (
    <>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <div className="fixed bottom-6 right-6 z-50">
            <Magnetic>
              <Button
                className="h-16 w-16 rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-primary/90"
                aria-label="Open chat"
              >
                <MessageCircle className="h-8 w-8" />
              </Button>
            </Magnetic>
          </div>
        </SheetTrigger>
        <SheetContent className="flex flex-col p-0">
          <SheetHeader className="p-4 border-b flex flex-row items-center justify-between">
            <SheetTitle className="font-headline flex items-center gap-2 text-white">
              <Bot className="text-blue-400" />
              CivixAI Voice Assistant
            </SheetTitle>
            <div className="flex items-center gap-2 mr-6">
              <Badge variant="outline" className="text-[10px] text-blue-300 border-blue-500/30 bg-blue-500/10">
                Wispr Flow
              </Badge>
              <WisprFlowGuideModal />
            </div>
          </SheetHeader>
          <ScrollArea className="flex-grow p-4" ref={scrollAreaRef}>
            <div className="space-y-4">
              {messages.length === 0 && (
                <div className="p-6 text-center space-y-3 rounded-2xl bg-white/5 border border-white/10 my-4">
                  <div className="w-12 h-12 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center mx-auto">
                    <Bot className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold text-white text-base">CivixAI में आपका स्वागत है</h3>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-sm mx-auto">
                    नीचे दिए गए बॉक्स पर टैप करके Wispr Flow बबल से अपनी स्थिति बोलें (हिंदी/Hinglish/English)। CivixAI आपके लिए सही सरकारी योजनाएं खोजेगा।
                  </p>
                  <div className="pt-2 flex flex-col gap-1.5 text-left text-xs">
                    <p className="text-slate-400 text-[11px] font-medium uppercase tracking-wider">उदाहरण के लिए टैप करें:</p>
                    <button
                      type="button"
                      onClick={() => sendQuery("मैं बिजनौर का छोटा किसान हूं, फसल सहायता की योजनाएं बताएं")}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-left transition-all"
                    >
                      🌾 मैं बिजनौर का छोटा किसान हूं, फसल सहायता बताएं
                    </button>
                    <button
                      type="button"
                      onClick={() => sendQuery("मेरी उम्र 62 वर्ष है, पेंशन और स्वास्थ्य योजनाएं बताएं")}
                      className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-left transition-all"
                    >
                      👵 मेरी उम्र 62 वर्ष है, पेंशन और स्वास्थ्य योजनाएं बताएं
                    </button>
                  </div>
                </div>
              )}
              <AnimatePresence>
                {messages.map((message) => (
                  <motion.div
                    key={message.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.3 }}
                    className={`flex items-end gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                  >
                    {message.role === 'bot' && (
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="bg-blue-600 text-white"><Bot className="w-4 h-4" /></AvatarFallback>
                      </Avatar>
                    )}
                    <div
                      className={`max-w-xs rounded-xl px-4 py-2.5 sm:max-w-sm md:max-w-md ${message.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-white/10 border border-white/10 text-slate-100'
                        }`}
                    >
                      <p className="whitespace-pre-wrap leading-relaxed text-sm">{message.text}</p>
                      
                      {message.role === 'bot' && (
                        <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between">
                          <ReadAloudButton text={message.text} />
                        </div>
                      )}

                      {message.redirectUrl && (
                        <Button asChild size="sm" className="mt-2.5 w-full bg-blue-600 hover:bg-blue-500 text-white shadow-md font-medium">
                          <Link href={message.redirectUrl} onClick={() => setIsOpen(false)}>
                            पात्र योजनाओं की सूची देखें
                          </Link>
                        </Button>
                      )}
                    </div>
                    {message.role === 'user' && (
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarFallback className="bg-slate-700 text-white"><User className="w-4 h-4" /></AvatarFallback>
                      </Avatar>
                    )}
                  </motion.div>
                ))}
                {isLoading && (
                  <motion.div
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-end gap-2 justify-start"
                  >
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className="bg-blue-600 text-white"><Bot className="w-4 h-4" /></AvatarFallback>
                    </Avatar>
                    <div className="bg-white/10 border border-white/10 rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs text-slate-300">
                      <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                      <span>सरकारी नियमों से जांच हो रही है...</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </ScrollArea>
          <div className="p-3 border-t border-white/10 bg-[#070712]">
            <form onSubmit={handleSubmit} className="flex flex-col gap-2">
              <label htmlFor="chatbot-voice-textarea" className="sr-only">
                Type or use Wispr Flow
              </label>
              <div className="relative rounded-xl bg-white/5 border border-white/10 focus-within:border-blue-500/60 p-2">
                <textarea
                  id="chatbot-voice-textarea"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="Wispr Flow बबल से बोलें या टाइप करें..."
                  rows={2}
                  className="w-full resize-none bg-transparent text-sm text-slate-100 placeholder:text-slate-400 focus:outline-none"
                  autoComplete="off"
                />
                <div className="flex items-center justify-between pt-1 border-t border-white/5 text-[11px] text-slate-400">
                  <span>
                    {input.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setInput('')}
                        className="text-slate-400 hover:text-red-400 inline-flex items-center gap-0.5"
                      >
                        <X className="w-3 h-3" /> साफ करें
                      </button>
                    ) : (
                      '🎙️ Wispr Flow Android 13+'
                    )}
                  </span>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!input.trim() || isLoading}
                    className="h-7 px-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold gap-1"
                  >
                    <span>भेजें</span>
                    <Send className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
