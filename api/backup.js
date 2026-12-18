export default async function handler(req, res) {
  const KV_URL = process.env.KV_REST_API_URL;
  const KV_TOKEN = process.env.KV_REST_API_TOKEN;
  const API_KEY = process.env.BACKUP_API_KEY || "";

  if (!KV_URL || !KV_TOKEN) {
    return res.status(500).json({ error: "Configure KV_REST_API_URL e KV_REST_API_TOKEN na Vercel." });
  }
  if (API_KEY && req.headers["x-backup-key"] !== API_KEY) {
    return res.status(401).json({ error: "Chave de backup inválida." });
  }

  const key = "vendraos:backup:latest";

  if (req.method === "POST") {
    try {
      const payload = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
      const r = await fetch(`${KV_URL}/set/${encodeURIComponent(key)}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${KV_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: payload
      });
      if (!r.ok) return res.status(502).json({ error: "Erro ao gravar no banco." });
      return res.status(200).json({ ok: true, savedAt: new Date().toISOString() });
    } catch {
      return res.status(500).json({ error: "Falha ao processar o backup." });
    }
  }

  if (req.method === "GET") {
    try {
      const r = await fetch(`${KV_URL}/get/${encodeURIComponent(key)}`, {
        headers: { Authorization: `Bearer ${KV_TOKEN}` }
      });
      const json = await r.json();
      if (!json.result) return res.status(404).json({ error: "Nenhum backup encontrado na nuvem." });
      const data = typeof json.result === "string" ? JSON.parse(json.result) : json.result;
      return res.status(200).json(data);
    } catch {
      return res.status(500).json({ error: "Falha ao ler o backup." });
    }
  }

  return res.status(405).json({ error: "Método não permitido." });
}
