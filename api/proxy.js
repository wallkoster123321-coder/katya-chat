process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const authKey = process.env.GIGACHAT_KEY;
  if (!authKey) return res.status(500).json({ error: 'GIGACHAT_KEY не настроен' });

  try {
    const tokenRes = await fetch('https://ngw.devices.sberbank.ru:9443/api/v2/oauth', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
        'RqUID': Math.random().toString(36).slice(2) + Date.now().toString(36),
        'Authorization': `Basic ${authKey}`
      },
      body: 'scope=GIGACHAT_API_PERS'
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) return res.status(500).json({ error: tokenData });

    const messages = [
      { role: 'system', content: 'Ты — Катя, обычная школьница. Отвечай коротко, как в реальном чате, 1–2 предложения. Не пиши абзацы, не говори что ты ИИ. Сейчас 1 класс, вы почти не общаетесь.' },
      ...(req.body.history || []),
      { role: 'user', content: req.body.message }
    ];

    const chatRes = await fetch('https://api.giga.chat/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenData.access_token}` },
      body: JSON.stringify({ model: 'GigaChat', messages, max_tokens: 200, temperature: 0.9 })
    });
    const chatData = await chatRes.json();
    const answer = chatData?.choices?.[0]?.message?.content?.trim() || '...';

    res.status(200).json({ answer });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
}
