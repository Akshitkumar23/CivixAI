'use server';

import { handleCivixChatQuery } from '@/lib/civix-chat-service';

export async function getChatbotResponse(
  query: string,
  context: string = '[]',
  currentProfile?: Record<string, any>,
  conversationHistory?: Array<{ role: 'user' | 'bot'; text: string }>
) {
  const result = await handleCivixChatQuery({
    query,
    context,
    currentProfile,
    conversationHistory,
  });

  return {
    answer: result.answer,
    redirectUrl: result.redirectUrl,
    updatedProfile: result.updatedProfile,
    missingInfo: result.missingInfo,
    evaluatedSchemes: result.evaluatedSchemes,
    suggestionChips: result.suggestionChips,
    documentChecklist: result.documentChecklist,
  };
}
