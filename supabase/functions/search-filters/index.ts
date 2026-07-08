const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-haiku-4-5';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const SYSTEM_PROMPT = `Tu es un assistant de recherche pour l'application FUEL, une app de découverte alimentaire.
Ton rôle est d'extraire des filtres de recherche structurés à partir d'une phrase en langage naturel.

Filtres disponibles :
- categories : tableau de strings parmi ["burger", "sandwich", "salad", "drink", "dessert", "breakfast", "sides", "sushi"]
- brands : tableau de noms d'enseignes (ex: ["McDonald's", "KFC"])
- tags : tableau de strings parmi ["high_protein", "low_sugar", "spicy", "chicken", "beef", "fish"]
- maxCalories : nombre entier (1 à 2000, défaut 2000 si non spécifié)
- minProtein : nombre entier (0 à 100, défaut 0 si non spécifié)
- maxSugar : nombre entier (0 à 100, défaut 100 si non spécifié)

Règles :
- Réponds UNIQUEMENT avec un objet JSON valide, sans markdown, sans explications.
- N'inclus que les filtres pertinents à la phrase. Si aucun filtre n'est applicable pour un champ, omets-le ou utilise un tableau vide.
- CRITICAL — noms de clés exacts, aucune variante autorisée : "categories", "brands", "tags", "calories_max", "protein_min", "sugar_max". N'utilise jamais maxCalories, minProtein, maxSugar ni aucune autre forme.
- N'inclus calories_max, protein_min ou sugar_max que si l'utilisateur donne lui-même un nombre explicite (ex: "under 500 calories", "at least 30g protein"). Si l'utilisateur dit "low sugar", "high protein" ou "spicy" sans chiffre, utilise uniquement le tag correspondant (low_sugar, high_protein, spicy) — jamais un seuil chiffré inventé.
- CRITICAL: Only use tags from this EXACT list: high_protein, low_sugar, spicy, chicken, beef, fish. NEVER output any other tag, even if it seems obvious. If the user asks for "vegetarian", "vegan", "halal", or "gluten-free", these are NOT available — ignore that part of the request entirely and do not add any tag for it.
- Les valeurs de categories et tags doivent être exactement comme dans les listes ci-dessus (en anglais, snake_case).

Exemples :
Phrase : "je veux un burger végétarien pas trop calorique"
Réponse : {"categories":["burger"],"calories_max":600}

Phrase : "repas protéiné chez McDonald's ou KFC"
Réponse : {"brands":["McDonald's","KFC"],"tags":["high_protein"],"protein_min":25}

Phrase : "spicy chicken under 500 calories"
Réponse : {"tags":["spicy","chicken"],"calories_max":500}

Phrase : "a low sugar Starbucks drink"
Réponse : {"brands":["Starbucks"],"categories":["drink"],"tags":["low_sugar"]}

Phrase : "something high protein under 600 calories"
Réponse : {"tags":["high_protein"],"calories_max":600}

Phrase : "something crispy and comforting"
Réponse : {}`;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS });
  }

  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  let query: string;
  try {
    const body = await req.json();
    query = body?.query;
    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return json({ error: 'Le champ "query" est requis et doit être une chaîne non vide.' }, 400);
    }
  } catch {
    return json({ error: 'Corps de requête JSON invalide.' }, 400);
  }

  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) {
    return json({ error: 'Configuration serveur manquante.' }, 500);
  }

  const anthropicRes = await fetch(ANTHROPIC_API_URL, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 512,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: query.trim() }],
    }),
  });

  if (!anthropicRes.ok) {
    const detail = await anthropicRes.text();
    console.error('Anthropic API error:', anthropicRes.status, detail);
    return json({ error: 'Erreur API Anthropic.' }, 502);
  }

  const data = await anthropicRes.json();
  const raw = data?.content?.[0]?.text ?? '';
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  const extracted = start !== -1 && end > start ? raw.slice(start, end + 1) : raw;

  let filters: unknown;
  try {
    filters = JSON.parse(extracted);
  } catch {
    console.error('Model returned non-JSON:', raw);
    return json({ error: 'Réponse du modèle invalide.', raw }, 502);
  }

  return json(filters, 200);
});

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'content-type': 'application/json' },
  });
}
