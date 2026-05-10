// file: src/app/api/ioc/route.js
// API Proxy — forwards IOC analysis requests to the Python backend

export async function POST(request) {
  try {
    const body = await request.json();

    const backendUrl = process.env.IOC_BACKEND_URL || "http://127.0.0.1:8000";

    const res = await fetch(`${backendUrl}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120000), // 120s timeout for AI analysis
    });

    if (!res.ok) {
      const errText = await res.text();
      return Response.json(
        { error: `Backend error ${res.status}: ${errText}` },
        { status: res.status }
      );
    }

    const data = await res.json();
    return Response.json(data);
  } catch (error) {
    console.error("IOC Proxy Error:", error);

    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return Response.json(
        { error: "Backend timeout — analysis took too long." },
        { status: 504 }
      );
    }

    return Response.json(
      { error: "Cannot connect to IOC backend. Make sure it is running on port 8000." },
      { status: 502 }
    );
  }
}

// Health‐check proxy
export async function GET() {
  try {
    const backendUrl = process.env.IOC_BACKEND_URL || "http://127.0.0.1:8000";
    const res = await fetch(`${backendUrl}/`, { signal: AbortSignal.timeout(3000) });
    const data = await res.json();
    return Response.json({ status: "online", ...data });
  } catch {
    return Response.json({ status: "offline" }, { status: 503 });
  }
}
