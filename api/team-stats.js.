export default async function handler(req, res) {
  try {
    const token = process.env.FOOTBALL_DATA_TOKEN;
    const teamId = req.query.teamId;

    if (!token) {
      return res.status(500).json({
        error: "Falta configurar el token de fútbol"
      });
    }

    if (!teamId || !/^\d+$/.test(String(teamId))) {
      return res.status(400).json({
        error: "Identificador de equipo no válido"
      });
    }

    const response = await fetch(
      `https://api.football-data.org/v4/teams/${teamId}/matches?status=FINISHED&limit=5`,
      {
        headers: {
          "X-Auth-Token": token
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "No se pudieron consultar los partidos",
        details: data
      });
    }

    const matches = data.matches || [];

    let wins = 0;
    let draws = 0;
    let losses = 0;
    let goalsFor = 0;
    let goalsAgainst = 0;

    const results = matches.map(match => {
      const isHome = match.homeTeam.id === Number(teamId);

      const scored = isHome
        ? match.score.fullTime.home
        : match.score.fullTime.away;

      const conceded = isHome
        ? match.score.fullTime.away
        : match.score.fullTime.home;

      goalsFor += scored ?? 0;
      goalsAgainst += conceded ?? 0;

      if (scored > conceded) wins++;
      else if (scored === conceded) draws++;
      else losses++;

      return {
        opponent: isHome
          ? match.awayTeam.name
          : match.homeTeam.name,
        date: match.utcDate,
        goalsFor: scored,
        goalsAgainst: conceded,
        result: scored > conceded
          ? "Victoria"
          : scored === conceded
            ? "Empate"
            : "Derrota"
      };
    });

    return res.status(200).json({
      teamId: Number(teamId),
      matchesPlayed: matches.length,
      wins,
      draws,
      losses,
      goalsFor,
      goalsAgainst,
      averageGoalsFor: matches.length
        ? Number((goalsFor / matches.length).toFixed(2))
        : 0,
      averageGoalsAgainst: matches.length
        ? Number((goalsAgainst / matches.length).toFixed(2))
        : 0,
      results
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
