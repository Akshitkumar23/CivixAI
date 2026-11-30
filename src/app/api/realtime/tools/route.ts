import { NextResponse } from 'next/server';
import { handleCivixChatQuery } from '@/lib/civix-chat-service';
import schemesData from '@/lib/schemes.json' with { type: 'json' };
import { enforceRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, { bucket: 'realtime-tools', limit: 60, windowMs: 60_000 });
  if (limited) return limited;

  try {
    const body = await req.json();
    const { action, arguments: args, conversationHistory = [] } = body;

    if (!action) {
      return NextResponse.json({ error: 'Missing action parameter' }, { status: 400 });
    }

    // ── 1. EVALUATE SCHEME ELIGIBILITY ──
    if (action === 'evaluate_scheme_eligibility') {
      const {
        query,
        state,
        district,
        occupation,
        landSize,
        hasLand,
        landOwnership,
        crop,
        age,
        gender,
        annualIncome,
        casteCategory,
        isBPL,
        existingBenefits,
      } = args || {};

      const currentProfile: Record<string, any> = {};
      if (state) currentProfile.state = state;
      if (district) currentProfile.district = district;
      if (occupation) currentProfile.occupation = occupation;
      if (landSize !== undefined && landSize !== null) {
        currentProfile.landSize = Number(landSize);
        currentProfile.hasLand = Number(landSize) > 0;
      }
      if (hasLand !== undefined) currentProfile.hasLand = Boolean(hasLand);
      if (landOwnership) currentProfile.landOwnership = landOwnership;
      if (crop) currentProfile.crop = crop;
      if (age) currentProfile.age = Number(age);
      if (gender) currentProfile.gender = gender;
      if (annualIncome) currentProfile.annualIncome = Number(annualIncome);
      if (casteCategory) currentProfile.casteCategory = casteCategory;
      if (isBPL !== undefined) currentProfile.isBPL = Boolean(isBPL);
      if (Array.isArray(existingBenefits)) currentProfile.existingBenefits = existingBenefits;

      const evalResult = await handleCivixChatQuery({
        query: query || 'Check statutory scheme eligibility',
        currentProfile,
        conversationHistory,
      });

      return NextResponse.json({
        success: true,
        action: 'evaluate_scheme_eligibility',
        evaluatedSchemes: evalResult.evaluatedSchemes,
        missingInfo: evalResult.missingInfo,
        updatedProfile: evalResult.updatedProfile,
        suggestionChips: evalResult.suggestionChips,
        documentChecklist: evalResult.documentChecklist,
        answerText: evalResult.answer,
      });
    }

    // ── 2. UPDATE CITIZEN PROFILE ──
    if (action === 'update_citizen_profile') {
      return NextResponse.json({
        success: true,
        action: 'update_citizen_profile',
        updatedProfile: args || {},
      });
    }

    // ── 3. GET SCHEME DETAILS ──
    if (action === 'get_scheme_details') {
      const schemeId = (args?.schemeId || '').trim().toLowerCase();
      const allSchemes = (schemesData as any).schemes || [];
      const found = allSchemes.find(
        (s: any) =>
          s.id.toLowerCase() === schemeId ||
          s.slug?.toLowerCase() === schemeId ||
          s.name.toLowerCase().includes(schemeId)
      );

      if (!found) {
        return NextResponse.json({
          success: false,
          error: `Scheme '${schemeId}' not found in verified government schemes.`,
        });
      }

      return NextResponse.json({
        success: true,
        scheme: {
          id: found.id,
          name: found.name,
          slug: found.slug,
          sponsor: found.sponsor,
          category: found.category,
          benefitSummary: found.benefitSummary || found.description,
          applicationUrl: found.applicationUrl || 'https://up.gov.in',
          documents: found.documents || ['Aadhaar Card', 'Bank Passbook'],
          eligibilityRules: found.eligibilityCriteria || found.eligibilityRules,
        },
      });
    }

    return NextResponse.json({ error: `Unknown tool action: ${action}` }, { status: 400 });
  } catch (error) {
    console.error('Realtime Tools Execution Error:', error);
    return NextResponse.json({ error: 'Tool execution failed' }, { status: 500 });
  }
}
