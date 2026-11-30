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
  Smartphone,
  Sparkles,
  Keyboard,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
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
            <span>Voice Options Guide</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md sm:max-w-lg bg-[#0a0a14] border-white/10 text-slate-200">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-1">
            <Badge className="bg-blue-600/20 text-blue-300 border-blue-500/30">
              CivixAI Voice Architecture
            </Badge>
            <Badge variant="outline" className="text-slate-400 border-white/10 text-[11px]">
              Truthful Integration
            </Badge>
          </div>
          <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-400" />
            Voice Input & Dictation Workflow
          </DialogTitle>
          <DialogDescription className="text-sm text-slate-400">
            CivixAI provides two genuine voice discovery workflows: external Wispr Flow dictation and internal CivixAI Live Voice.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 py-2 text-sm">
          {/* Method 1: Genuine Wispr Flow App Dictation */}
          <div className="rounded-xl bg-blue-950/20 border border-blue-900/30 p-3.5 space-y-2">
            <h4 className="font-semibold text-blue-300 text-xs uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                1. Wispr Flow External Dictation (Android & Desktop)
              </span>
              <Badge variant="outline" className="text-[10px] text-emerald-400 border-emerald-500/30">
                Official Model
              </Badge>
            </h4>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300 leading-relaxed">
              <li>
                <strong className="text-white">Focus the composer:</strong> Tap the CivixAI search box or chat input.
              </li>
              <li>
                <strong className="text-white">Activate Wispr Flow:</strong> Tap the floating Wispr Flow bubble on your Android screen, or press your desktop Wispr hotkey.
              </li>
              <li>
                <strong className="text-white">Speak naturally:</strong> Dictate your situation in Hindi, Hinglish, or English.
              </li>
              <li>
                <strong className="text-white">Review & Edit:</strong> Wispr Flow inserts the text directly into the focused field. You can edit any details before submitting.
              </li>
            </ol>
            <div className="pt-1 flex items-center justify-end">
              <a
                href="https://docs.wisprflow.ai/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                <span>Wispr Flow Documentation</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          </div>

          {/* Method 2: CivixAI Live Voice */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-3.5 space-y-2">
            <h4 className="font-semibold text-white text-xs uppercase tracking-wider flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-blue-400" />
                2. CivixAI Live Voice (Conversational Assistant)
              </span>
              <Badge className="text-[10px] bg-blue-600/30 text-blue-300 border-blue-500/30">
                Realtime Voice
              </Badge>
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed">
              Click <strong className="text-white">CivixAI Live Voice</strong> to start an interactive speech session. Features natural turn-taking, active voice orb animations, live subtitles, and <strong className="text-white">instant barge-in interruption</strong> (speak to stop the assistant immediately).
            </p>
          </div>

          {/* Method 3: Typing */}
          <div className="rounded-xl bg-white/5 border border-white/10 p-3 space-y-1">
            <h4 className="font-semibold text-slate-300 text-xs flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5" />
              <span>3. Standard Keyboard Typing</span>
            </h4>
            <p className="text-[11px] text-slate-400">
              You can also type your requirements directly in Hindi, Hinglish, or English at any time without microphone permissions.
            </p>
          </div>

          {/* Privacy & Safety */}
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300">
            <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            <span>100% Private: No audio recordings are permanently stored. Zero PII collection.</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
