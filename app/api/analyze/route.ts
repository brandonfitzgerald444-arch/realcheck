import { NextRequest, NextResponse } from 'next/server'

export const maxDuration = 60

const SYSTEM_PROMPT = `You are an expert photo forensics analyst specializing in detecting digital retouching, photo editing, and AI-generated or AI-enhanced images. You analyze photos for signs of manipulation relevant to dating app and social media contexts.

Analyze the provided image and respond ONLY with a valid JSON object. No markdown, no code fences, no preamble.

The JSON must have this exact structure:
{
  "overall_probability": <integer 0-100, probability that notable retouching or AI enhancement was used>,
  "verdict_headline": <short punchy verdict string, e.g. "Likely Authentic" or "Heavy Retouching Detected">,
  "verdict_summary": <1-2 sentence summary for a non-expert user>,
  "detail": <2-3 sentences of detailed observations for the user>,
  "signals": [
    {
      "name": <signal name, e.g. "Skin Smoothing">,
      "probability": <integer 0-100>,
      "note": <1 sentence explanation>,
      "region": <bounding box as % of image: { "x": 0-100, "y": 0-100, "w": 0-100, "h": 0-100 } with x,y as top-left, or null if whole-image signal>
    }
  ]
}

Include 4-6 signals: Skin Smoothing, Background Manipulation, Facial Feature Reshaping, Lighting Inconsistencies, AI Face Generation, Body Reshaping, Color Grading / Filters, Clone Stamping / Healing.
Only include signals visible in this image. Be honest and calibrated — not every photo is heavily edited.`

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'API key not configured' }, { status: 500 })
    }

    const { imageBase64, imageType } = await req.json()
    if (!imageBase64 || !imageType) {
      return NextResponse.json({ error: 'Missing image data' }, { status: 400 })
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1400,
        system: SYSTEM_PROMPT,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: imageType, data: imageBase64 } },
            { type: 'text', text: 'Analyze this photo for retouching and AI enhancement, including region coordinates for localized signals.' }
          ]
        }]
      })
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json({ error: data.error?.message || 'API error' }, { status: response.status })
    }

    const rawText = data.content.map((b: { text?: string }) => b.text || '').join('')
    const clean = rawText.replace(/```json|```/g, '').trim()
    const parsed = JSON.parse(clean)

    return NextResponse.json(parsed)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
