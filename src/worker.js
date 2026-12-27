export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Polish alerts API
    if (url.pathname === "/api/alerts.json") {
      return new Response(
        JSON.stringify({
          alerts: [],
          error: "Live alert source not connected"
        }),
        {
          status: 503,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store"
          }
        }
      );
    }

    // HTML, GeoJSON and other static files
    return env.ASSETS.fetch(request);
  }
};