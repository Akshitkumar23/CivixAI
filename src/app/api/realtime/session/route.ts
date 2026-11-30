import { NextResponse } from 'next/server';
import { CIVIX_VOICE_INSTRUCTIONS, CIVIX_REALTIME_TOOLS } from '@/lib/realtime-config';
import { enforceRateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const limited = enforceRateLimit(req, { bucket: 'realtime-session', limit: 10, windowMs: 60_000 });
  if (limited) return limited;

  if (process.env.VOICE_ENABLED?.trim().toLowerCase() === 'false') {
    return NextResponse.json({
      ok: false,
      status: 'disabled',
      provider: 'openai_realtime',
      message: 'Live AI Voice is disabled for this deployment (VOICE_ENABLED=false).',
      fallback: 'browser_voice_fallback',
      tools: CIVIX_REALTIME_TOOLS,
    });
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();

  // If no API key is configured on the server, return a clean unavailable status with secure setup instructions.
  if (!apiKey) {
    return NextResponse.json({
      ok: false,
      status: 'unavailable',
      provider: 'openai_realtime',
      message: 'Live AI Voice is currently unavailable because OPENAI_API_KEY is not configured on the server.',
      setupGuide: {
        step1: 'Add OPENAI_API_KEY=sk-... to your local .env file.',
        step2: 'Ensure your OpenAI account/project has Realtime API access enabled.',
        step3: 'Restart the server.',
      },
      fallback: 'browser_voice_fallback',
      tools: CIVIX_REALTIME_TOOLS,
    });
  }

  try {
    const model = process.env.OPENAI_REALTIME_MODEL || 'gpt-4o-realtime-preview-2024-12-17';
    const voice = process.env.OPENAI_REALTIME_VOICE || 'alloy';

    const response = await fetch('https://api.openai.com/v1/realtime/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        voice,
        modalities: ['audio', 'text'],
        instructions: CIVIX_VOICE_INSTRUCTIONS,
        input_audio_transcription: {
          model: 'whisper-1',
        },
        turn_detection: {
          type: 'server_vad',
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 500,
        },
        tools: CIVIX_REALTIME_TOOLS,
        tool_choice: 'auto',
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.warn('OpenAI Realtime session error response:', response.status, errText);
      return NextResponse.json({
        ok: false,
        status: 'error',
        statusCode: response.status,
        message: `OpenAI Realtime API error: ${response.statusText}`,
        fallback: 'interactive_voice',
        tools: CIVIX_REALTIME_TOOLS,
      }, { status: 200 }); // return 200 with fallback info so client handles gracefully
    }

    const data = await response.json();
    return NextResponse.json({
      ok: true,
      status: 'active',
      client_secret: data.client_secret?.value,
      expires_at: data.client_secret?.expires_at,
      session_id: data.id,
      model: data.model,
      voice: data.voice,
      tools: CIVIX_REALTIME_TOOLS,
    });
  } catch (error: any) {
    console.error('Realtime Session Creation Exception:', error);
    return NextResponse.json({
      ok: false,
      status: 'exception',
      message: error.message || 'Internal server error creating Realtime session',
      fallback: 'interactive_voice',
      tools: CIVIX_REALTIME_TOOLS,
    }, { status: 200 });
  }
}
