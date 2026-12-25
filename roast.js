export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY belum diatur di Vercel" });
  }

  try {
    const { name = "Kamu", habit = "", mode = "solo", enemy = "" } = req.body || {};
    const cleanName = String(name).trim().slice(0, 32) || "Kamu";
    const cleanEnemy = String(enemy).trim().slice(0, 32) || "Lawan";
    const cleanHabit = String(habit).trim().slice(0, 80);

    const prompt =
      mode === "vs"
        ? `Buat 1 kalimat roasting tongkrongan pendek (maks 24 kata, bahasa Indonesia gaul/akrab, boleh pakai kata kasar tongkrongan seperti anjing/monyet/nyet/goblog sebagai candaan) untuk mengadu ${cleanName} vs ${cleanEnemy}${cleanHabit ? ` soal kebiasaan "${cleanHabit}"` : ""}. Tanpa tanda kutip pembuka/penutup.`
        : `Buat 1 kalimat roasting tongkrongan pendek (maks 24 kata, bahasa Indonesia gaul/akrab, boleh pakai kata kasar tongkrongan seperti anjing/monyet/nyet/goblog sebagai candaan) untuk ${cleanName}${cleanHabit ? ` soal kebiasaan "${cleanHabit}"` : ""}. Tanpa tanda kutip pembuka/penutup.`;

    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" +
      encodeURIComponent(apiKey);

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 1.05,
          maxOutputTokens: 90
        }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Gagal memanggil Gemini API"
      });
    }

    const line =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      `${cleanName}, AI aja bingung mau nge-roast lu dari mana, monyet.`;

    return res.status(200).json({ line });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Server error" });
  }
}
