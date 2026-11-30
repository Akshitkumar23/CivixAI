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
import { HelpCircle, Smartphone, Sparkles, Keyboard, ShieldCheck, ExternalLink } from 'lucide-react';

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
            <span>Voice Options Guide</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md sm:max-w-lg bg-[#0a0a14] border-white/10 text-slate-200">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-blue-600/20 text-blue-300 border-blue-500/30">
              Wispr Flow गाइड
            </Badge>
          </div>
          <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-400" />
            Wispr Flow से बोलकर इनपुट कैसे दें
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-400">
            Wispr Flow ऐप का उपयोग करके आप बिना टाइप किए सीधे बोलकर अपनी जानकारी दर्ज कर सकते हैं।
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-2 text-sm">
          {/* Method 1: Mobile (Android) */}
          <div className="rounded-xl bg-blue-950/20 border border-blue-900/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-blue-300 text-xs uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                1. मोबाइल पर (Android Floating Bubble)
              </span>
              <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/30">
                Android
              </Badge>
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <li>
                चैट बॉक्स या सर्च इनपुट पर टैप करें।
              </li>
              <li>
                अपनी स्क्रीन पर दिख रहे Wispr Flow के फ्लोटिंग बबल पर टैप करें।
              </li>
              <li>
                हिंदी, हिंग्लिश या अंग्रेजी में अपनी स्थिति बोलें।
              </li>
              <li>
                बोला गया टेक्स्ट तुरंत चैट इनपुट में आ जाएगा, फिर Send दबाएं।
              </li>
            </ol>
          </div>

          {/* Method 2: Desktop (Windows / Mac) */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2">
            <h4 className="font-semibold text-white text-xs uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Keyboard className="w-4 h-4 text-blue-400" />
                2. कंप्यूटर / लैपटॉप पर (Wispr Flow Hotkey)
              </span>
              <Badge variant="outline" className="text-[10px] text-blue-400 border-blue-500/30">
                Desktop
              </Badge>
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <li>
                चैट कंपोजर पर क्लिक करके कर्सर रखें।
              </li>
              <li>
                Wispr Flow का शॉर्टकट की दबाएं और बोलें।
              </li>
              <li>
                बोला गया वाक्य इनपुट में दर्ज हो जाएगा, फिर Send दबाएं।
              </li>
            </ol>
          </div>

          {/* Privacy & Safety */}
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>100% सुरक्षित और निजी: कोई ऑडियो डेटा सेव नहीं होता।</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
