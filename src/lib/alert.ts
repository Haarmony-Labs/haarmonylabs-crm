/** Optional Telegram alert. Deliberately leaves out the person's name and phone number. */
export async function alertNewLead(id: string, need: string, city: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  const text = `New website lead: ${need || "enquiry"}${city ? `, ${city}` : ""}. Contact them within 15 minutes.\n${process.env.APP_URL ?? ""}/leads/${id}`;
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: chat, text }), signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) console.error("telegram alert failed", r.status);
  } catch {
    console.error("telegram alert failed");
  }
}
