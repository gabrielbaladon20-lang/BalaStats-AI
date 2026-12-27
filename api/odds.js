export default async function handler(req, res) {
  try {
    const key = process.env.MOVIODDS_API_KEY;

    if (!key) {
      return res.status(500).json({
        error: "Falta MOVIODDS_API_KEY en Vercel"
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
        error: data.error || "Error consultando MoviOdds"
      });
    }

    const normalize = value =>
      String(value || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");

    let matches = data.matches || [];

    const home = req.query.home;
    const away = req.query.away;

    if (home) {
  matches = matches.filter(match =>
    normalize(match.home).includes(normalize(home))
  );
}

if (away) {
  matches = matches.filter(match =>
    normalize(match.away).includes(normalize(away))
  );
}

    const result = matches.map(match => ({
      id: match.id,
      home: match.home,
      away: match.away,
      league: match.league,
      kickoff: match.kickoff_utc,
      inPlay: match.in_play,
      quotes: (match.quotes || [])
        .filter(q => !q.suspended && Number(q.odds_dec) > 1)
        .map(q => ({
          market: q.group_name || q.group_id || "",
          label: q.label || "",
          side: q.side || "",
          line: q.line || "",
          odds: Number(q.odds_dec)
        }))
    }));

    return res.status(200).json({
      source: "Bet365 vía MoviOdds",
      total: result.length,
      matches: result,
      warming: data.warming || false
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
