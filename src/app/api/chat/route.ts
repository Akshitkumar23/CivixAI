import { NextResponse } from 'next/server';
import { handleCivixChatQuery, CivixChatInput } from '@/lib/civix-chat-service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body: CivixChatInput = await req.json();
    const result = await handleCivixChatQuery(body);
    return NextResponse.json(result);
  } catch (error: any) {
    console.error('Chat API Error:', error);
    return NextResponse.json(
      {
        answer: 'We encountered an issue processing your request. Please try again or browse verified schemes directly.',
        error: error.message,
        evaluatedSchemes: [],
        missingInfo: [],
        suggestionChips: [],
        documentChecklist: [],
      },
      { status: 500 }
    );
  }
}
