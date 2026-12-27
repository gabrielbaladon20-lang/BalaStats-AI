
export default async function handler(req, res) {
  try {
    const key = process.env.MOVIODDS_API_KEY;

    if (!key) {
      return res.status(500).json({
        error: "Falta configurar MOVIODDS_API_KEY en Vercel"
      });
    }

    const response = await fetch(
      "https://moviodds.com/odds?sport=soccer",
      {
        headers: {
          "X-API-Key": key,
          "Accept-Encoding": "gzip"
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: data.error || "Error consultando las cuotas"
      });
    }

    const home = String(req.query.home || "").toLowerCase().trim();
    const away = String(req.query.away || "").toLowerCase().trim();

    if (!home || !away) {
      return res.status(400).json({
        error: "Indica los equipos local y visitante"
      });
    }

    const normalize = value =>
      value.normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

    const match = (data.matches || []).find(item =>
      normalize(item.home) === normalize(home) &&
      normalize(item.away) === normalize(away)
    );

    if (!match) {
      return res.status(404).json({
        error: "No encontramos ese partido en el mercado de Bet365"
      });
    }

    return res.status(200).json({
      source: "Bet365 vía MoviOdds",
      match: {
        id: match.id,
        home: match.home,
        away: match.away,
        league: match.league,
        kickoff: match.kickoff_utc,
        inPlay: match.in_play
      },
      quotes: (match.quotes || []).map(q => ({
        market: q.group_name || "",
        label: q.label || "",
        side: q.side || "",
        line: q.line || "",
        odds: q.odds_dec,
        suspended: q.suspended || false
      })).filter(q => !q.suspended && Number(q.odds) > 1)
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
