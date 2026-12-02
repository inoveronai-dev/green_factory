import Anthropic from "@anthropic-ai/sdk";

const VYZVA =
  "Na fotke je pokladničný doklad zo slovenského obchodu. Vráť iba JSON s celkovou sumou na úhradu v eurách (pole suma, číslo s desatinnou bodkou), dátumom vo formáte YYYY-MM-DD a názvom obchodu. Jednotlivé položky nevypisuj. Ak sumu nevieš prečítať, vráť suma: null.";

export async function POST(request: Request) {
  const telo = (await request.json()) as { obrazok?: string };
  const kluc = process.env.ANTHROPIC_API_KEY;
  if (!kluc) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    return Response.json({ suma: 87.4, datum: "2026-07-14", obchod: "Hornbach", ukazkove: true });
  }

  try {
    const klient = new Anthropic({ apiKey: kluc });
    const odpoved = await klient.messages.create({
      model: process.env.AI_MODEL || "claude-haiku-5-5",
      max_tokens: 300,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "image",
              source: { type: "base64", media_type: "image/jpeg", data: telo.obrazok ?? "" },
            },
            { type: "text", text: VYZVA },
          ],
        },
      ],
    });
    const text = odpoved.content
      .filter((cast): cast is Anthropic.TextBlock => cast.type === "text")
      .map((cast) => cast.text)
      .join("\n");
    const cisty = text.replace(/```json|```/g, "").trim();
    const json = JSON.parse(cisty) as { suma?: number | null; datum?: string; obchod?: string };
    return Response.json({
      suma: typeof json.suma === "number" ? json.suma : null,
      datum: json.datum,
      obchod: json.obchod,
      ukazkove: false,
    });
  } catch {
    return Response.json({ suma: null, ukazkove: false });
  }
}
