export async function obrazokNaText(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const krok = 0x8000;
  for (let index = 0; index < bytes.length; index += krok) {
    binary += String.fromCharCode(...bytes.subarray(index, index + krok));
  }
  return btoa(binary);
}

export async function precitajSumuDokladu(obrazok: string): Promise<{
  suma: number | null;
  datum?: string;
  obchod?: string;
  ukazkove?: boolean;
}> {
  const odpoved = await fetch("/api/doklad", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ obrazok }),
  });
  if (!odpoved.ok) return { suma: null };
  return (await odpoved.json()) as { suma: number | null; datum?: string; obchod?: string; ukazkove?: boolean };
}
