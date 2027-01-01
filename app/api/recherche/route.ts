import type { NextRequest } from "next/server";

/*
 * Relais entre la barre de recherche et le modèle, hébergé sur Hugging Face
 * (https://huggingface.co/spaces/slayt/recherche-photos). Il ajoute le jeton
 * HF_RECHERCHE_TOKEN, qui ne doit jamais arriver dans le navigateur : sans lui,
 * Hugging Face n'accepte que quelques recherches par visiteur.
 */

export const maxDuration = 60; // le modèle peut mettre du temps à se réveiller

const modele = "https://slayt-recherche-photos.hf.space/gradio_api/call/search";

export async function GET(request: NextRequest) {
  const phrase = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!phrase || phrase.length > 200) return Response.json({ erreur: "phrase" }, { status: 400 });

  const jeton = process.env.HF_RECHERCHE_TOKEN;
  const headers: HeadersInit = { "Content-Type": "application/json", ...(jeton && { Authorization: `Bearer ${jeton}` }) };
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(55_000)]);

  try {
    // Gradio répond en deux temps : un numéro de demande, puis un flux qui finit par le résultat.
    const depot = await fetch(modele, { method: "POST", headers, body: JSON.stringify({ data: [phrase] }), signal });
    if (!depot.ok) throw new Error(`dépôt ${depot.status}`);
    const { event_id } = await depot.json();
    const flux = await (await fetch(`${modele}/${event_id}`, { headers, signal })).text();
    const fin = flux.match(/event: complete\s+data: (.*)/);
    if (!fin) throw new Error(flux.slice(0, 200));
    const noms: string[] = JSON.parse(fin[1])[0];
    // La même phrase donne toujours les mêmes photos : Vercel garde la réponse un jour.
    return Response.json(noms, { headers: { "Cache-Control": "public, s-maxage=86400" } });
  } catch (erreur) {
    console.error("recherche :", erreur instanceof Error ? erreur.message : erreur);
    return Response.json({ erreur: "modele" }, { status: 502 });
  }
}
