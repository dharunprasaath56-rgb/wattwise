import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface RequestBody {
  appliances: { name: string; kwh: number; percentage: number; level: string }[];
  billData: {
    previousReading: number | null;
    currentReading: number | null;
    unitsConsumed: number | null;
    totalAmount: number | null;
    billingPeriod: string | null;
  };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { appliances, billData } = (await req.json()) as RequestBody;

    const apiKey = Deno.env.get("OPENAI_API_KEY");
    if (!apiKey) {
      return generateFallbackRecommendations(appliances, billData);
    }

    const prompt = `You are an energy efficiency expert. Analyze this electricity bill and appliance usage data, then provide actionable recommendations.

Bill data:
- Units consumed: ${billData.unitsConsumed ?? 'unknown'} kWh
- Total amount: ${billData.totalAmount ?? 'unknown'}
- Billing period: ${billData.billingPeriod ?? 'unknown'}

Appliances and estimated usage:
${appliances.map((a) => `- ${a.name}: ${a.kwh} kWh/month (${a.percentage}% of total, ${a.level} usage)`).join('\n')}

Return a JSON array of recommendation objects. Each object must have:
- "appliance": string
- "tip": string (specific actionable energy-saving tip, max 2 sentences)
- "potential_savings_kwh": number (estimated monthly kWh savings)
- "potential_savings_cost": number (estimated monthly cost savings in local currency)
- "priority": "high" | "medium" | "low"

Focus on the highest-consuming appliances first. Provide one recommendation per appliance. Return ONLY the JSON array, no markdown or explanation.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: "You are an expert energy advisor. Return only valid JSON." },
          { role: "user", content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 1200,
      }),
    });

    if (!response.ok) {
      return generateFallbackRecommendations(appliances, billData);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content ?? "[]";

    let recommendations: unknown;
    try {
      recommendations = JSON.parse(content);
    } catch {
      const jsonMatch = content.match(/\[[\s\S]*\]/);
      recommendations = jsonMatch ? JSON.parse(jsonMatch[0]) : [];
    }

    return new Response(JSON.stringify({ recommendations }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});

function generateFallbackRecommendations(
  appliances: RequestBody["appliances"],
  billData: RequestBody["billData"],
) {
  const tipsMap: Record<string, string> = {
    "Fridge": "Set your fridge temperature to 37-40°F and ensure door seals are tight to prevent cold air leakage.",
    "Washing Machine": "Wash with cold water when possible and run full loads to maximize efficiency per cycle.",
    "AC": "Set your AC to 24°C (75°F) and clean filters monthly — dirty filters increase consumption by up to 15%.",
    "TV": "Enable eco-mode and reduce brightness by 20% to cut standby and active power draw.",
    "Fan": "Use fans alongside AC at a higher thermostat setting to circulate cool air more efficiently.",
    "Stove": "Match pot size to burner size and use lids to retain heat, reducing cook time and energy use.",
    "Oven": "Avoid preheating for dishes that cook over 45 minutes and batch-cook multiple items at once.",
    "Charging": "Unplug chargers when not in use and charge devices during off-peak hours if your plan supports it.",
  };

  const ratePerKwh = billData.totalAmount && billData.unitsConsumed
    ? billData.totalAmount / billData.unitsConsumed
    : 8;

  const recommendations = appliances
    .sort((a, b) => b.kwh - a.kwh)
    .map((a, i) => {
      const savingsPct = a.level === "high" ? 0.2 : a.level === "medium" ? 0.12 : 0.07;
      const savingsKwh = Math.round(a.kwh * savingsPct);
      return {
        appliance: a.name,
        tip: tipsMap[a.name] ?? "Reduce usage during peak hours and turn off when not needed.",
        potential_savings_kwh: savingsKwh,
        potential_savings_cost: Math.round(savingsKwh * ratePerKwh * 100) / 100,
        priority: i < 3 ? "high" : i < 6 ? "medium" : "low",
      };
    });

  return new Response(JSON.stringify({ recommendations }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
