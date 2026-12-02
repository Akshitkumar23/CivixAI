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
import { HelpCircle, Smartphone, Sparkles, Keyboard, ShieldCheck, ExternalLink, Monitor } from 'lucide-react';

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
            Set up Wispr Flow
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-400">
            Install Flow once, then it writes directly into this form wherever your cursor is active.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-2 text-sm">
          <ol className="grid grid-cols-3 gap-2 text-center text-[11px] text-slate-300">
            <li className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-2 py-2"><strong className="block text-blue-300">1</strong>Install Flow</li>
            <li className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-2 py-2"><strong className="block text-blue-300">2</strong>Allow its setup</li>
            <li className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-2 py-2"><strong className="block text-blue-300">3</strong>Dictate here</li>
          </ol>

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

          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2">
            <h4 className="font-semibold text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
              <Monitor className="w-4 h-4 text-blue-400" /> Windows
            </h4>
            <p className="text-xs leading-relaxed text-slate-300">Open the form, click this field, then hold your Flow push-to-talk shortcut. The default is <strong>Ctrl + Windows</strong>; Flow lets you change it in its settings.</p>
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
            <p className="text-xs leading-relaxed text-slate-300">Click the text box, hold your Flow push-to-talk hotkey, speak, release, then review and send. On Mac the default is <strong>Fn</strong>.</p>
          </div>

          {/* Privacy & Safety */}
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>Flow inserts text into this form; review it before sending sensitive details.</span>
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
            CivixAI cannot start or verify Flow. The “Use Wispr Flow” button only places the cursor in the correct field—Flow itself handles recording and insertion.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
