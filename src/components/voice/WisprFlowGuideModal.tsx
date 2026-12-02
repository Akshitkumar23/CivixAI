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
            <span>How it works</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md sm:max-w-lg bg-[#0a0a14] border-white/10 text-slate-200">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-400" />
            Use voice input
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-400">
            Click the text box, use your Wispr Flow hotkey or bubble, then review and send.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-2 text-sm">
          {/* Method 1: Mobile (Android) */}
          <div className="rounded-xl bg-blue-950/20 border border-blue-900/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-blue-300 text-xs uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                On mobile
              </span>
              <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/30">
                Android
              </Badge>
            </h4>
            <p className="text-xs leading-relaxed text-slate-300">Tap the text box, use the Flow bubble, then review and send.</p>
          </div>

          {/* Method 2: Desktop (Windows / Mac) */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2">
            <h4 className="font-semibold text-white text-xs uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Keyboard className="w-4 h-4 text-blue-400" />
                On desktop
              </span>
              <Badge variant="outline" className="text-[10px] text-blue-400 border-blue-500/30">
                Desktop
              </Badge>
            </h4>
            <p className="text-xs leading-relaxed text-slate-300">Click the text box, use your Flow hotkey, then review and send.</p>
          </div>

          {/* Privacy & Safety */}
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>Review your speech provider&apos;s privacy terms before sharing sensitive details.</span>
          </div>

          <a
            href="https://wisprflow.ai/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-blue-400/30 bg-blue-600/15 px-3 py-2.5 text-xs font-semibold text-blue-100 transition-colors hover:bg-blue-600/25"
          >
            Get Wispr Flow <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <p className="px-1 text-[11px] text-slate-500">
            CivixAI cannot verify whether Wispr Flow is active.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
