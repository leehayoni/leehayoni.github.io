// Vercel Serverless Function: POST /api/contact
// 포트폴리오 문의 폼 → Resend API로 arkly.onoff@gmail.com에 바로 메일 발송 (외부 폼 서비스 없음)
// 필요한 환경 변수 (Vercel → Project → Settings → Environment Variables)
//   RESEND_API_KEY  (필수)  Resend에서 발급한 API 키
//   CONTACT_TO      (선택)  받는 주소, 기본값 arkly.onoff@gmail.com
//   CONTACT_FROM    (선택)  보내는 주소, 기본값 Portfolio <onboarding@resend.dev>

const LIMITS = { name: 100, email: 200, subject: 200, budget: 100, message: 500 };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, message: 'Method not allowed' });
  }

  let body = req.body || {};
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  // 스팸 봇용 숨은 필드가 채워져 있으면 조용히 성공 처리
  if (body._honey) return res.status(200).json({ success: true });

  const data = {};
  for (const key of Object.keys(LIMITS)) {
    const value = String(body[key] ?? '').trim();
    if (!value) return res.status(400).json({ success: false, message: `${key} is required` });
    if (value.length > LIMITS[key]) return res.status(400).json({ success: false, message: `${key} is too long` });
    data[key] = value;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return res.status(400).json({ success: false, message: 'Invalid email' });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return res.status(500).json({ success: false, message: 'Mail is not configured' });

  const to = process.env.CONTACT_TO || 'arkly.onoff@gmail.com';
  const from = process.env.CONTACT_FROM || 'Portfolio <onboarding@resend.dev>';

  const rows = [['이름', data.name], ['이메일', data.email], ['프로젝트 종류', data.subject], ['예산 범위', data.budget]];
  const html = `
    <h2 style="font-family:sans-serif">포트폴리오 문의</h2>
    <table style="font-family:sans-serif;border-collapse:collapse">
      ${rows.map(([k, v]) => `<tr><td style="padding:6px 14px 6px 0;color:#888">${k}</td><td style="padding:6px 0">${esc(v)}</td></tr>`).join('')}
    </table>
    <p style="font-family:sans-serif;white-space:pre-wrap;margin-top:16px">${esc(data.message)}</p>`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\n${data.message}`;

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: data.email,
        subject: `[Portfolio] ${data.subject} — ${data.name}`,
        html,
        text,
      }),
    });
    if (!r.ok) {
      const detail = await r.text();
      console.error('Resend error', r.status, detail);
      return res.status(502).json({ success: false, message: 'Send failed' });
    }
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('Resend request failed', err);
    return res.status(502).json({ success: false, message: 'Send failed' });
  }
};
