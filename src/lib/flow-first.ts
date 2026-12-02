/**
 * Product policy for the Wispr Flow-first experience.
 *
 * Flow inserts text into focused fields, so a web page receives ordinary text and
 * cannot verify installation or identify the dictation provider.  We therefore
 * make Flow the primary route while treating the selected route as user-declared.
 */

export type FlowInputRoute = 'wispr_flow' | 'browser_voice' | 'keyboard';

export interface FlowInputRouteOption {
  id: FlowInputRoute;
  label: string;
  description: string;
  isPrimary: boolean;
  isAccessibilityFallback: boolean;
}

export const FLOW_PRIMARY_SETUP_STEPS = [
  'Open Wispr Flow on this device.',
  'Place the cursor in the CivixAI voice box.',
  'Use your Wispr Flow shortcut and describe your situation naturally.',
  'Review the inserted text, then continue to check your next steps.',
] as const;

export const FLOW_INPUT_ROUTES: readonly FlowInputRouteOption[] = [
  {
    id: 'wispr_flow',
    label: 'Dictate with Wispr Flow',
    description: 'Primary route: speak naturally in your language and let Flow place the text here.',
    isPrimary: true,
    isAccessibilityFallback: false,
  },
  {
    id: 'browser_voice',
    label: 'Use browser microphone',
    description: 'Accessibility fallback when Wispr Flow is unavailable on this device.',
    isPrimary: false,
    isAccessibilityFallback: true,
  },
  {
    id: 'keyboard',
    label: 'Type instead',
    description: 'Accessibility fallback for citizens who cannot or prefer not to dictate.',
    isPrimary: false,
    isAccessibilityFallback: true,
  },
] as const;

export const FLOW_TRANSPARENCY_NOTICE =
  'CivixAI cannot detect whether Wispr Flow is installed or used. Your selected input route is self-declared.';

/** Claims the product must never make because a browser cannot substantiate them. */
export const PROHIBITED_FLOW_CLAIM_PATTERNS = [
  /wispr\s+flow\s+(?:is\s+)?(?:verified|connected|detected)/i,
  /(?:verified|connected|detected)\s+wispr\s+flow/i,
  /wispr\s+flow\s+(?:is\s+)?mandatory/i,
  /must\s+(?:install|use)\s+wispr\s+flow/i,
] as const;

export function containsProhibitedFlowClaim(value: string): boolean {
  return PROHIBITED_FLOW_CLAIM_PATTERNS.some((pattern) => pattern.test(value));
}

export function getFlowInputRoute(id: FlowInputRoute): FlowInputRouteOption {
  const route = FLOW_INPUT_ROUTES.find((option) => option.id === id);
  if (!route) {
    throw new Error(`Unknown Flow input route: ${id}`);
  }
  return route;
}
