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
            <span>Set up Wispr Flow</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md sm:max-w-lg bg-[#0a0a14] border-white/10 text-slate-200">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-blue-600/20 text-blue-300 border-blue-500/30">
              Wispr Flow Guide
            </Badge>
          </div>
          <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-400" />
            Use Wispr Flow with CivixAI
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-400">
            CivixAI is designed Flow-first: focus an input, use Flow, then review the transcript before continuing.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-2 text-sm">
          <div className="rounded-xl border border-blue-400/25 bg-blue-500/10 p-3 text-xs leading-relaxed text-blue-100">
            <strong className="text-white">How it connects:</strong> Flow types into the focused field. CivixAI cannot detect whether Flow is installed or active, so this guide never claims to verify it.
          </div>
          {/* Method 1: Mobile (Android) */}
          <div className="rounded-xl bg-blue-950/20 border border-blue-900/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-blue-300 text-xs uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                1. On Mobile (Android Floating Bubble)
              </span>
              <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/30">
                Android
              </Badge>
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <li>
                Tap on the chat input or composer.
              </li>
              <li>
                Tap the floating Wispr Flow bubble on your screen.
              </li>
              <li>
                Speak your situation naturally in English, Hinglish, or Hindi.
              </li>
              <li>
                The transcribed text will appear in the box, then press Send.
              </li>
            </ol>
          </div>

          {/* Method 2: Desktop (Windows / Mac) */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2">
            <h4 className="font-semibold text-white text-xs uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Keyboard className="w-4 h-4 text-blue-400" />
                2. On Desktop (Wispr Flow Hotkey)
              </span>
              <Badge variant="outline" className="text-[10px] text-blue-400 border-blue-500/30">
                Desktop
              </Badge>
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <li>
                Click inside the chat composer.
              </li>
              <li>
                Press your Wispr Flow hotkey and speak.
              </li>
              <li>
                Your spoken words will appear in the box, then press Send.
              </li>
            </ol>
          </div>

          {/* Privacy & Safety */}
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>CivixAI does not record or retain microphone audio in this browser flow. Review your speech provider&apos;s privacy terms before dictating sensitive details.</span>
          </div>

          <a
            href="https://wisprflow.ai/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-blue-400/30 bg-blue-600/15 px-3 py-2.5 text-xs font-semibold text-blue-100 transition-colors hover:bg-blue-600/25"
          >
            Download Wispr Flow <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
