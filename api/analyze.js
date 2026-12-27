
export default async function handler(req, res) {
  try {
    const token = process.env.FOOTBALL_DATA_TOKEN;
    const homeTeamId = Number(req.query.homeTeamId);
    const awayTeamId = Number(req.query.awayTeamId);

    if (!token) {
      return res.status(500).json({ error: "Falta el token de fútbol" });
    }

    if (!homeTeamId || !awayTeamId || homeTeamId === awayTeamId) {
      return res.status(400).json({ error: "Equipos no válidos" });
    }

    async function getStats(teamId) {
      const response = await fetch(
        `https://api.football-data.org/v4/teams/${teamId}/matches?status=FINISHED&limit=10`,
        { headers: { "X-Auth-Token": token } }
      );

      if (!response.ok) throw new Error("Error consultando estadísticas");

      const data = await response.json();
      const matches = data.matches || [];

      if (!matches.length) throw new Error("No hay suficientes partidos");

      let goalsFor = 0;
      let goalsAgainst = 0;

      for (const match of matches) {
        const isHome = match.homeTeam.id === teamId;
        goalsFor += isHome ? match.score.fullTime.home : match.score.fullTime.away;
        goalsAgainst += isHome ? match.score.fullTime.away : match.score.fullTime.home;
      }

      return {
        attack: goalsFor / matches.length,
        defence: goalsAgainst / matches.length
      };
    }

    const [home, away] = await Promise.all([
      getStats(homeTeamId),
      getStats(awayTeamId)
    ]);

    const expectedHome = (home.attack + away.defence) / 2;
    const expectedAway = (away.attack + home.defence) / 2;

    function poisson(lambda, goals) {
      let result = Math.exp(-lambda);
      for (let i = 1; i <= goals; i++) result *= lambda / i;
      return result;
    }

    let homeWin = 0, draw = 0, awayWin = 0;
    let over15 = 0, over25 = 0, over35 = 0, bothScore = 0;

    for (let h = 0; h <= 10; h++) {
      for (let a = 0; a <= 10; a++) {
        const p = poisson(expectedHome, h) * poisson(expectedAway, a);

        if (h > a) homeWin += p;
        else if (h === a) draw += p;
        else awayWin += p;

        if (h + a >= 2) over15 += p;
        if (h + a >= 3) over25 += p;
        if (h + a >= 4) over35 += p;
        if (h > 0 && a > 0) bothScore += p;
      }
    }

    const percent = value => Number((value * 100).toFixed(1));

    return res.status(200).json({
      probabilities: {
        homeWin: percent(homeWin),
        draw: percent(draw),
        awayWin: percent(awayWin),
        over15: percent(over15),
        over25: percent(over25),
        over35: percent(over35),
        bothTeamsScore: percent(bothScore)
      },
      expectedGoals: {
        home: Number(expectedHome.toFixed(2)),
        away: Number(expectedAway.toFixed(2))
      },
      note: "Estimación basada en los últimos 10 partidos disponibles. No garantiza resultados."
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
