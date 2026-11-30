import { NextResponse } from 'next/server';
import { handleCivixChatQuery, CivixChatInput } from '@/lib/civix-chat-service';
import { enforceRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, { bucket: 'chat', limit: 20, windowMs: 60_000 });
  if (limited) return limited;

  try {
    const body: CivixChatInput = await req.json();
    const result = await handleCivixChatQuery(body);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Chat API Error:', error);
    return NextResponse.json(
      {
        answer: 'We encountered an issue processing your request. Please try again or browse verified schemes directly.',
        evaluatedSchemes: [],
        missingInfo: [],
        suggestionChips: [],
        documentChecklist: [],
      },
      { status: 500 }
    );
  }
}
