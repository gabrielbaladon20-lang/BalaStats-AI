export default async function handler(req, res) {
  try {
    const token = process.env.FOOTBALL_DATA_TOKEN;

    if (!token) {
      return res.status(500).json({
        error: "Falta configurar FOOTBALL_DATA_TOKEN en Vercel"
      });
    }

    const response = await fetch(
      
"https://api.football-data.org/v4/matches?dateFrom=2026-12-27&dateTo=2027-01-04",
      {
        headers: {
          "X-Auth-Token": token
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    
const matches = (data.matches || []).map(match => ({
  id: String(match.id),
  sport: "football",
  competition: match.competition?.name || "",
  home_team: match.homeTeam?.name || "",
  away_team: match.awayTeam?.name || "",
  home_team_id: match.homeTeam?.id || null,
  away_team_id: match.awayTeam?.id || null,
  match_date: match.utcDate,
  status: match.status,
  home_score: match.score?.fullTime?.home ?? null,
  away_score: match.score?.fullTime?.away ?? null
}));


    return res.status(200).json({ matches });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
