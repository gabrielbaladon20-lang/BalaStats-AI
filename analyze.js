
export default async function handler(req, res) {
  try {
    const token = process.env.FOOTBALL_DATA_TOKEN;
    const { homeTeamId, awayTeamId } = req.query;

    if (!token) {
      return res.status(500).json({
        error: "Falta configurar el token de fútbol"
      });
    }

    if (!/^\d+$/.test(String(homeTeamId)) ||
        !/^\d+$/.test(String(awayTeamId))) {
      return res.status(400).json({
        error: "Identificadores de equipos no válidos"
      });
    }

    async function getStats(teamId) {
      const response = await fetch(
        `https://api.football-data.org/v4/teams/${teamId}/matches?status=FINISHED&limit=5`,
        { headers: { "X-Auth-Token": token } }
      );

      if (!response.ok) throw new Error("No se pudieron consultar los partidos");

      const data = await response.json();
      const matches = data.matches || [];

      if (matches.length < 3) {
        throw new Error("No hay suficientes partidos para analizar");
      }

      let scored = 0;
      let conceded = 0;

      for (const match of matches) {
        const isHome = match.homeTeam.id === Number(teamId);
        scored += isHome ? match.score.fullTime.home : match.score.fullTime.away;
        conceded += isHome ? match.score.fullTime.away : match.score.fullTime.home;
      }

      return {
        attack: scored / matches.length,
        defence: conceded / matches.length,
        matches: matches.length
      };
    }

    const [home, away] = await Promise.all([
      getStats(homeTeamId),
      getStats(awayTeamId)
    ]);

    const homeGoals = (home.attack + away.defence) / 2;
    const awayGoals = (away.attack + home.defence) / 2;

    function factorial(n) {
      let result = 1;
      for (let i = 2; i <= n; i++) result *= i;
      return result;
    }

    function poisson(k, lambda) {
      return Math.exp(-lambda) * Math.pow(lambda, k) / factorial(k);
    }

    const homeProb = Array.from({length: 9}, (_, i) => poisson(i, homeGoals));
    const awayProb = Array.from({length: 9}, (_, i) => poisson(i, awayGoals));

    let winHome = 0, draw = 0, winAway = 0;
    let over15 = 0, over25 = 0, over35 = 0, btts = 0;

    for (let h = 0; h <= 8; h++) {
      for (let a = 0; a <= 8; a++) {
        const p = homeProb[h] * awayProb[a];

        if (h > a) winHome += p;
        else if (h === a) draw += p;
        else winAway += p;

        if (h + a >= 2) over15 += p;
        if (h + a >= 3) over25 += p;
        if (h + a >= 4) over35 += p;
        if (h > 0 && a > 0) btts += p;
      }
    }

    const percent = n => Number((n * 100).toFixed(1));

    return res.status(200).json({
      matchesUsed: {
        home: home.matches,
        away: away.matches
      },
      expectedGoals: {
        home: Number(homeGoals.toFixed(2)),
        away: Number(awayGoals.toFixed(2))
      },
      probabilities: {
        homeWin: percent(winHome),
        draw: percent(draw),
        awayWin: percent(winAway),
        over15: percent(over15),
        over25: percent(over25),
        over35: percent(over35),
        bothTeamsScore: percent(btts)
      },
      note: "Estimación estadística; no garantiza resultados."
    });

  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
