export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const apiKey = process.env.GOOGLE_CLOUD_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ error: 'API key not configured on server' });
    }

    try {
        const { imageBase64 } = req.body;
        if (!imageBase64) {
            return res.status(400).json({ error: 'No image data provided' });
        }

        const prompt = `Analyze the facial expression in this image. Respond ONLY with a valid JSON object (no markdown, no code fences). Use this exact format:
{
  "primary_emotion": "<one of: joy, trust, surprise, anticipation, anger, disgust, sadness, boredom, neutral>",
  "confidence": <number 0-100>,
  "description": "<one sentence describing the expression>",
  "scores": {
    "joy": <0-100>,
    "trust": <0-100>,
    "surprise": <0-100>,
    "anticipation": <0-100>,
    "anger": <0-100>,
    "disgust": <0-100>,
    "sadness": <0-100>,
    "boredom": <0-100>
  }
}
If no face is detected, return: {"primary_emotion":"neutral","confidence":0,"description":"No face detected","scores":{"joy":0,"trust":0,"surprise":0,"anticipation":0,"anger":0,"disgust":0,"sadness":0,"boredom":0}}`;

        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

        const response = await fetch(geminiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        { text: prompt },
                        {
                            inline_data: {
                                mime_type: 'image/jpeg',
                                data: imageBase64
                            }
                        }
                    ]
                }],
                generationConfig: {
                    temperature: 0.1,
                    maxOutputTokens: 300
                }
            })
        });

        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            return res.status(response.status).json({
                error: errData.error?.message || `Gemini API error ${response.status}`
            });
        }

        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const jsonStr = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const result = JSON.parse(jsonStr);

        return res.status(200).json(result);
    } catch (err) {
        return res.status(500).json({ error: err.message || 'Internal server error' });
    }
}
