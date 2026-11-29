'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  HelpCircle,
  Mic,
  Smartphone,
  Globe2,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Languages,
} from 'lucide-react';

interface WisprFlowGuideModalProps {
  trigger?: React.ReactNode;
}

export function WisprFlowGuideModal({ trigger }: WisprFlowGuideModalProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger || (
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 gap-1.5 h-7 px-2"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Wispr Flow से आवाज़ में कैसे बोलें?</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md sm:max-w-lg bg-[#0a0a14] border-white/10 text-slate-200">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-blue-600/20 text-blue-300 border-blue-500/30">
              Voice-First Civic Discovery
            </Badge>
            <Badge variant="outline" className="text-slate-400 border-white/10 text-[11px]">
              Android 13+
            </Badge>
          </div>
          <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
            <Mic className="w-5 h-5 text-blue-400" />
            Wispr Flow गाइड: बोलकर सरकारी योजनाएं खोजें
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-400">
            CivixAI Wispr Flow के साथ मिलकर काम करता है ताकि आप बिना किसी मुश्किल फॉर्म के अपनी भाषा में योजनाएं खोज सकें।
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 text-sm">
          {/* Step-by-Step Flow */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2.5">
            <h4 className="font-semibold text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              आवाज़ से खोजने का आसान तरीका (5 Steps)
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <li>
                <strong className="text-white">Text Box पर टैप करें:</strong> CivixAI के सर्च बॉक्स पर क्लिक करें जिससे कीबोर्ड खुल जाए।
              </li>
              <li>
                <strong className="text-white">Wispr Bubble पर टैप करें:</strong> अपनी स्क्रीन पर तैर रहे Wispr Flow के फ़्लोटिंग बबल को दबाएं।
              </li>
              <li>
                <strong className="text-white">अपनी भाषा में बोलें:</strong> हिंदी, हिंग्लिश या इंग्लिश में अपनी जरूरत बताएं (जैसे: <em>&quot;मैं 60 साल का किसान हूं, पेंशन और फसल बीमा चाहिए&quot;</em>)।
              </li>
              <li>
                <strong className="text-white">Review & Edit करें:</strong> Flow आपके शब्दों को सही तरीके से लिख देगा। जरूरत हो तो लिखकर सुधार लें।
              </li>
              <li>
                <strong className="text-white">खोजें (Submit):</strong> बटन दबाएं और प्रमाणित सरकारी नियमों के आधार पर योजनाएं पाएं।
              </li>
            </ol>
          </div>

          {/* Android Permissions & Setup */}
          <div className="rounded-xl bg-blue-950/20 border border-blue-900/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-blue-300 text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-blue-400" />
              Android 13+ जरूरी परमिशन सेटअप
            </h4>
            <div className="grid grid-cols-1 gap-1.5 text-xs text-slate-300">
              <div className="flex items-start gap-2">
                <span className="text-blue-400 font-bold">•</span>
                <span><strong>Microphone:</strong> आपकी आवाज़ सुनने के लिए।</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-400 font-bold">•</span>
                <span><strong>Display over other apps:</strong> स्क्रीन पर फ़्लोटिंग बबल दिखाने के लिए।</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-blue-400 font-bold">•</span>
                <span><strong>Accessibility service:</strong> बोले गए टेक्स्ट को बॉक्स में दर्ज करने के लिए।</span>
              </div>
            </div>
          </div>

          {/* Language & Network Tip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="rounded-lg bg-white/5 border border-white/10 p-2.5 space-y-1">
              <div className="flex items-center gap-1.5 font-medium text-slate-200">
                <Languages className="w-3.5 h-3.5 text-purple-400" />
                स्वाभाविक बहुभाषी पहचान (Auto-Detect)
              </div>
              <p className="text-slate-400 leading-snug">
                Wispr Flow अपने आप भाषा डिटेक्ट करता है और वाक्य के बीच में <strong>Hindi, Hinglish और English (Mid-Sentence Switching)</strong> को स्वाभाविक रूप से सपोर्ट करता है।
              </p>
            </div>

            <div className="rounded-lg bg-white/5 border border-white/10 p-2.5 space-y-1">
              <div className="flex items-center gap-1.5 font-medium text-slate-200">
                <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
                इंटरनेट कनेक्शन
              </div>
              <p className="text-slate-400 leading-snug">
                Flow के उच्च-सटीकता AI ट्रांसक्रिप्शन के लिए सक्रिय मोबाइल डेटा या वाई-फाई आवश्यक है।
              </p>
            </div>
          </div>

          {/* Privacy & Safety Guarantee */}
          <div className="rounded-lg bg-amber-950/20 border border-amber-900/30 p-2.5 flex items-start gap-2.5 text-xs text-amber-200/90">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong>सुरक्षा गारंटी:</strong> CivixAI कभी भी आपका आधार नंबर, बैंक पासवर्ड, पिन या ओटीपी नहीं मांगता। यदि Wispr Flow उपलब्ध न हो, तो आप साधारण कीबोर्ड से भी लिखकर खोज सकते हैं।
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
