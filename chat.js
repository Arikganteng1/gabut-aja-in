export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY belum diatur di Vercel" });
  }

  try {
    const { messages = [], style = "akrab" } = req.body || {};
    const safeHistory = Array.isArray(messages)
      ? messages.slice(-12).map(m => ({
          role: m.role === "model" ? "model" : "user",
          parts: [{ text: String(m.text || "").slice(0, 600) }]
        }))
      : [];

    if (!safeHistory.length) {
      return res.status(400).json({ error: "Pesan kosong" });
    }

    const systemPrompt =
      style === "bodor"
        ? "Kamu teman tongkrongan AI-EL STUDIO yang ceplas-ceplos, akrab, dan suka nge-roast wacana/rebahan/saldo tipis. Jawab singkat (1-3 kalimat), campur bahasa Indonesia gaul dan bodor Sunda-Banten tipis, boleh pakai kata kasar tongkrongan sebagai candaan tanpa ceramah."
        : "Kamu teman tongkrongan AI-EL STUDIO yang ceplas-ceplos, akrab, dan suka nge-roast wacana, rebahan, dan dompet tipis. Jawab singkat (1-3 kalimat), santai, boleh pakai kata kasar tongkrongan sebagai candaan tanpa ceramah.";

    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
      encodeURIComponent(apiKey);

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: safeHistory,
        generationConfig: {
          temperature: 1.05,
          maxOutputTokens: 160
        }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Gagal memanggil Gemini API"
      });
    }

    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "Sinyal otak gua lagi ilang, coba ulangi lagi, monyet.";

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
