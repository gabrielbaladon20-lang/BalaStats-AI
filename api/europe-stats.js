export default async function handler(req, res) {
  try {
    const apiKey = process.env.API_FOOTBALL_KEY;
    const teamId = Number(req.query.teamId);

    if (!apiKey) {
      return res.status(500).json({
        error: "Falta API_FOOTBALL_KEY en Vercel"
      });
    }

    if (!teamId) {
      return res.status(400).json({
        error: "Falta el identificador del equipo"
      });
    }

    const response = await fetch(
      `https://v3.football.api-sports.io/fixtures?team=${teamId}&last=10&status=FT`,
      {
        headers: {
          "x-apisports-key": apiKey
        }
      }
    );

    const data = await response.json();

    if (!response.ok || data.errors && Object.keys(data.errors).length) {
      return res.status(502).json({
        error: data.errors || "Error consultando API-Football"
      });
    }

    const matches = data.response || [];

    if (!matches.length) {
      return res.status(404).json({
        error: "No hay partidos finalizados disponibles para este equipo"
      });
    }

    let played = 0;
    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;

    for (const match of matches) {
      const isHome = match.teams.home.id === teamId;
      const scored = isHome
        ? match.goals.home
        : match.goals.away;
      const conceded = isHome
        ? match.goals.away
        : match.goals.home;

      if (scored === null || conceded === null) continue;

      played++;
      goalsFor += scored;
      goalsAgainst += conceded;

      if (scored > conceded) wins++;
      else if (scored === conceded) draws++;
      else losses++;
    }

    if (!played) {
      return res.status(404).json({
        error: "No hay resultados válidos disponibles"
      });
    }

    return res.status(200).json({
      teamId,
      played,
      wins,
      draws,
      losses,
      goalsFor,
      goalsAgainst,
      attack: Number((goalsFor / played).toFixed(2)),
      defence: Number((goalsAgainst / played).toFixed(2)),
      source: "API-Football",
      note: "Estadísticas de los últimos partidos finalizados disponibles."
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
