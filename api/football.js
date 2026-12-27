export default async function handler(req, res) {
  try {
    const token = process.env.FOOTBALL_DATA_TOKEN;

    if (!token) {
      return res.status(500).json({
        error: "Falta configurar el token de fútbol en Vercel"
      });
    }

    const today = new Date();
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);

    const dateFrom = today.toISOString().slice(0, 10);
    const dateTo = nextWeek.toISOString().slice(0, 10);

    const response = await fetch(
      `https://api.football-data.org/v4/matches?dateFrom=${dateFrom}&dateTo=${dateTo}`,
      {
        headers: {
          "X-Auth-Token": token
        }
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Football-Data ha rechazado la consulta",
        details: data
      });
    }

    return res.status(200).json({
      matches: data.matches || [],
      count: (data.matches || []).length,
      source: "football-data.org"
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
}
