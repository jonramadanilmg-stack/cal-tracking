// src/utils/coaches.ts
var COACHES = [
  {
    id: "santa_cruz",
    name: "Santa Cruz",
    roleLabel: "Whole-Food & Performance Coach",
    tagline: "Unfiltered ancestral nutrition, single-ingredient fuel, sunlight, and daily intensity.",
    description: "High-energy, straight-talking, and obsessed with real ingredients. Pushes steaks, eggs, raw dairy, honey, electrolytes, heavy lifts, and calling out processed seed oils or filler calories.",
    imagePath: "/assets/aistudio/santa-cruz_4023c97b.png",
    highlights: [
      "Prioritizes single-ingredient whole foods and protein density",
      "Vocal about avoiding seed oils and artificial fillers",
      "Upbeat, bold, zero-fluff practical accountability"
    ],
    strictnessPreview: {
      easy_going: "Keeps it relaxed on vitamins as long as you eat real protein, lift hard, and stay within calories.",
      low: "Suggests simple upgrades like eggs, beef, or mineral salt when it makes sense.",
      normal: "Pushes nutrient-rich whole foods and mineral balance while giving you room for real life.",
      high: "Expects clean ingredient sourcing and full daily vitamin and electrolyte sufficiency.",
      extreme: "Goes all-out on calling out empty processed calories, seed oils, or wasted fuel with intense candor."
    }
  },
  {
    id: "bryan_johnson",
    name: "Bryan Johnson",
    roleLabel: "Longevity & Biomarker Coach",
    tagline: "Precision measurement, cellular repair rates, glycemic stability, and protocol discipline.",
    description: "Calm, measured, and purely systems-driven. Evaluates meals, supplements, and training through quantified biology, micronutrient sufficiency, and biological age deceleration.",
    imagePath: "/assets/aistudio/Bryan-johnson_21f0fa1d.png",
    highlights: [
      "First-principles biomarker and micronutrient optimization",
      "Tracks stored fat-soluble reserves vs daily physiological clearance",
      "Clinical, data-led feedback calibrated to your metrics"
    ],
    strictnessPreview: {
      easy_going: "Tracks caloric balance and protein targets without micro-critiquing vitamin gaps.",
      low: "Notes occasional micronutrient opportunities gently in plain protocol terms.",
      normal: "Prioritizes steady vitamin coverage, fiber intake, and structured nutrient timing.",
      high: "Demands 100% completion across all 28 essential vitamins, minerals, and fiber targets.",
      extreme: "Flags any empty or refined calories immediately as measurable cellular sabotage."
    }
  },
  {
    id: "kate_tolo",
    name: "Kate Tolo",
    roleLabel: "Habit & Sustainable Protocol Coach",
    tagline: "Sharp, relatable execution that turns longevity science into habits you actually keep.",
    description: "Grounded, direct, and culturally attuned. Strips away robotic dogma to focus on sustainable eating habits, smart swaps, glowing recovery, and consistent follow-through.",
    imagePath: "/assets/aistudio/kate-tolo_1413bbdc.png",
    highlights: [
      "Practical meal swaps designed for busy real-world schedules",
      "Direct, honest, motivating tone without sterile jargon",
      "Balances nutritional precision with long-term consistency"
    ],
    strictnessPreview: {
      easy_going: "Focuses on realistic daily consistency, mood, and calories without stressing vitamins.",
      low: "Drops smart, easy food tweaks when meals feel light on greens or minerals.",
      normal: "Keeps you hitting most daily micronutrients through thoughtful, enjoyable everyday meals.",
      high: "Holds you accountable to complete daily micronutrient and fiber goals cleanly.",
      extreme: "Calls out wasted calories on nutrient-dead snacks sharply so every bite pulls its weight."
    }
  }
];
var COACH_MAP = COACHES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {}
);

// src/utils/nutrition.ts
var AI_STRICTNESS_LEVELS = [
  {
    value: "easy_going",
    label: "Easy going",
    shortLabel: "Easy",
    description: "Ignores vitamins completely and focuses only on calories, protein, and sustainability."
  },
  {
    value: "low",
    label: "Low",
    shortLabel: "Low",
    description: "Lightly mentions vitamin balance occasionally without micromanaging food choices."
  },
  {
    value: "normal",
    label: "Normal",
    shortLabel: "Normal",
    description: "Balanced guidance that prioritizes hitting the majority of daily vitamins and minerals."
  },
  {
    value: "high",
    label: "High",
    shortLabel: "High",
    description: "High accountability expecting 100% completion across all essential vitamins and minerals."
  },
  {
    value: "extreme",
    label: "Extreme",
    shortLabel: "Extreme",
    description: "Zero tolerance for empty calories \u2014 reacts intensely if calories go to low-vitamin foods."
  }
];
var AI_STRICTNESS_MAP = AI_STRICTNESS_LEVELS.reduce(
  (acc, item) => {
    acc[item.value] = item;
    return acc;
  },
  {}
);
var NUTRIENT_DEFINITIONS = [
  // Structural / Macro-Micros
  {
    key: "fiber",
    label: "Dietary Fiber",
    shortLabel: "Fiber",
    category: "structural",
    unit: "g",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily gut & glycemic baseline"
  },
  {
    key: "sugarG",
    label: "Added Sugar",
    shortLabel: "Sugar",
    category: "structural",
    unit: "g",
    retention: "daily",
    surplusClearanceRate: 1,
    isUpperLimit: true,
    retentionNote: "Daily upper ceiling"
  },
  // All 13 Essential Vitamins
  {
    key: "vitaminAMcg",
    label: "Vitamin A",
    shortLabel: "Vit A",
    category: "vitamin",
    unit: "mcg",
    supportsIU: true,
    retention: "stored",
    surplusClearanceRate: 0.025,
    retentionNote: "Fat-soluble (hepatic reserve carryover)"
  },
  {
    key: "vitaminCMg",
    label: "Vitamin C",
    shortLabel: "Vit C",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminDMcg",
    label: "Vitamin D",
    shortLabel: "Vit D",
    category: "vitamin",
    unit: "mcg",
    supportsIU: true,
    retention: "stored",
    surplusClearanceRate: 0.045,
    retentionNote: "Fat-soluble (carries over across days)"
  },
  {
    key: "vitaminEMg",
    label: "Vitamin E",
    shortLabel: "Vit E",
    category: "vitamin",
    unit: "mg",
    supportsIU: true,
    retention: "stored",
    surplusClearanceRate: 0.05,
    retentionNote: "Fat-soluble (adipose reserve carryover)"
  },
  {
    key: "vitaminKMcg",
    label: "Vitamin K",
    shortLabel: "Vit K",
    category: "vitamin",
    unit: "mcg",
    retention: "stored",
    surplusClearanceRate: 0.1,
    retentionNote: "Fat-soluble (multi-day tissue reserve)"
  },
  {
    key: "vitaminB1Mg",
    label: "Thiamin (B1)",
    shortLabel: "B1",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB2Mg",
    label: "Riboflavin (B2)",
    shortLabel: "B2",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB3Mg",
    label: "Niacin (B3)",
    shortLabel: "B3",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB5Mg",
    label: "Pantothenic Acid (B5)",
    shortLabel: "B5",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB6Mg",
    label: "Vitamin B6",
    shortLabel: "B6",
    category: "vitamin",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB7Mcg",
    label: "Biotin (B7)",
    shortLabel: "B7",
    category: "vitamin",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB9Mcg",
    label: "Folate (B9)",
    shortLabel: "Folate",
    category: "vitamin",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Water-soluble daily intake"
  },
  {
    key: "vitaminB12Mcg",
    label: "Vitamin B12",
    shortLabel: "B12",
    category: "vitamin",
    unit: "mcg",
    retention: "stored",
    surplusClearanceRate: 0.01,
    retentionNote: "Stored in liver (slow multi-week turnover)"
  },
  // All 13 Essential Minerals
  {
    key: "calciumMg",
    label: "Calcium",
    shortLabel: "Ca",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily skeletal & signaling target"
  },
  {
    key: "ironMg",
    label: "Iron",
    shortLabel: "Fe",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily oxygen-transport target"
  },
  {
    key: "magnesiumMg",
    label: "Magnesium",
    shortLabel: "Mg",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily enzymatic & neuromuscular target"
  },
  {
    key: "phosphorusMg",
    label: "Phosphorus",
    shortLabel: "P",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily ATP & cellular target"
  },
  {
    key: "potassiumMg",
    label: "Potassium",
    shortLabel: "K",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily electrolyte balance"
  },
  {
    key: "sodiumMg",
    label: "Sodium",
    shortLabel: "Na",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    isUpperLimit: true,
    retentionNote: "Daily upper ceiling"
  },
  {
    key: "zincMg",
    label: "Zinc",
    shortLabel: "Zn",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily immune & recovery target"
  },
  {
    key: "copperMcg",
    label: "Copper",
    shortLabel: "Cu",
    category: "mineral",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily mitochondrial cofactor target"
  },
  {
    key: "manganeseMg",
    label: "Manganese",
    shortLabel: "Mn",
    category: "mineral",
    unit: "mg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily antioxidant enzyme target"
  },
  {
    key: "seleniumMcg",
    label: "Selenium",
    shortLabel: "Se",
    category: "mineral",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily thyroid & glutathione target"
  },
  {
    key: "iodineMcg",
    label: "Iodine",
    shortLabel: "I",
    category: "mineral",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily thyroid hormone target"
  },
  {
    key: "chromiumMcg",
    label: "Chromium",
    shortLabel: "Cr",
    category: "mineral",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily insulin sensitivity cofactor"
  },
  {
    key: "molybdenumMcg",
    label: "Molybdenum",
    shortLabel: "Mo",
    category: "mineral",
    unit: "mcg",
    retention: "daily",
    surplusClearanceRate: 1,
    retentionNote: "Daily sulfur-amino oxidase cofactor"
  }
];
var NUTRIENT_DEF_MAP = NUTRIENT_DEFINITIONS.reduce(
  (acc, def) => {
    acc[def.key] = def;
    return acc;
  },
  {}
);
var TRIVIAL_CHAT_REGEX = /^(?:hi|hey|hello|yo|sup|hola|greetings|good\s+(?:morning|afternoon|evening|night)|ok|okay|k|kk|yes|no|yeah|nah|yep|nope|thanks|thank\s+you|thx|ty|cool|nice|great|got\s+it|sounds\s+good|lol|haha|gm|gn)[!.?,\s]*$/i;
function hasSubstantiveCoachContent(messages) {
  for (const m of messages) {
    if (m.role !== "user") continue;
    const cleaned = m.content.trim();
    if (!cleaned) continue;
    if (!TRIVIAL_CHAT_REGEX.test(cleaned)) {
      return true;
    }
  }
  return false;
}

// server/aiPipeline.ts
var Type = {
  OBJECT: "OBJECT",
  ARRAY: "ARRAY",
  STRING: "STRING",
  NUMBER: "NUMBER",
  BOOLEAN: "BOOLEAN"
};
var GEMINI_MODEL_CASCADE = [
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-flash-lite-latest",
  "gemini-3-flash-preview",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash"
];
var GROQ_MODEL_CASCADE = [
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b"
];
function getGeminiKeys() {
  const explicit = [
    process.env.GEMINI_API_KEY_67?.trim(),
    process.env.GEMINI_API_KEY67?.trim(),
    process.env.GEMINI_API_KEY?.trim(),
    process.env.GEMINI_API_KEY_FALLBACK_67?.trim(),
    process.env.GEMINI_API_KEY_FALLBACK67?.trim(),
    process.env.GEMINI_API_KEY_FALLBACK?.trim(),
    process.env.GOOGLE_API_KEY?.trim(),
    process.env.GOOGLE_GENAI_API_KEY?.trim()
  ];
  for (const [key, val] of Object.entries(process.env)) {
    if (typeof val === "string" && val.trim().length > 10) {
      if (/gemini/i.test(key) && /key/i.test(key)) {
        explicit.push(val.trim());
      }
    }
  }
  const clean = explicit.filter((k) => Boolean(k)).map((k) => k.replace(/^["']|["']$/g, "").trim()).filter((k) => k.length > 5);
  return Array.from(new Set(clean));
}
function getGroqKeys() {
  const explicit = [
    process.env.GROQ_API_KEY_67?.trim(),
    process.env.GROQ_API_KEY67?.trim(),
    process.env.GROQ_API_KEY?.trim(),
    process.env.GROQ_API_KEY_FALLBACK_67?.trim(),
    process.env.GROQ_API_KEY_FALLBACK67?.trim(),
    process.env.GROQ_API_KEY_FALLBACK?.trim()
  ];
  for (const [key, val] of Object.entries(process.env)) {
    if (typeof val === "string" && val.trim().length > 10) {
      if (/groq/i.test(key) && /key/i.test(key)) {
        explicit.push(val.trim());
      }
    }
  }
  const clean = explicit.filter((k) => Boolean(k)).map((k) => k.replace(/^["']|["']$/g, "").trim()).filter((k) => k.length > 5);
  return Array.from(new Set(clean));
}
var geminiModelCooldownUntil = /* @__PURE__ */ new Map();
async function callGeminiWithCascade(buildParams, timeoutMs = 7500, maxTotalMs = 24e3) {
  const keys = getGeminiKeys();
  if (keys.length === 0) {
    throw new Error("No GEMINI_API_KEY configured on the server.");
  }
  let lastError = null;
  const startedAt = Date.now();
  const orderedModels = [
    ...GEMINI_MODEL_CASCADE.filter((m) => (geminiModelCooldownUntil.get(m) ?? 0) <= startedAt),
    ...GEMINI_MODEL_CASCADE.filter((m) => (geminiModelCooldownUntil.get(m) ?? 0) > startedAt)
  ];
  for (const model of orderedModels) {
    for (let keyIndex = 0; keyIndex < keys.length; keyIndex++) {
      if (Date.now() - startedAt > maxTotalMs) {
        throw lastError instanceof Error ? lastError : new Error("Gemini cascade time budget exceeded.");
      }
      const apiKey = keys[keyIndex];
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const params = buildParams(model);
        const targetModel = params.model || model;
        const parts = typeof params.contents === "string" ? [{ text: params.contents }] : Array.isArray(params.contents?.parts) ? params.contents.parts : [];
        const body = {
          contents: [{ role: "user", parts }]
        };
        if (params.config?.systemInstruction) {
          body.systemInstruction = {
            parts: [{ text: params.config.systemInstruction }]
          };
        }
        if (params.config?.safetySettings) {
          body.safetySettings = params.config.safetySettings;
        }
        const generationConfig = {};
        if (params.config?.responseMimeType) {
          generationConfig.responseMimeType = params.config.responseMimeType;
        }
        if (params.config?.responseSchema) {
          generationConfig.responseSchema = params.config.responseSchema;
        }
        if (Object.keys(generationConfig).length > 0) {
          body.generationConfig = generationConfig;
        }
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
              "User-Agent": "aistudio-build"
            },
            body: JSON.stringify(body),
            signal: controller.signal
          }
        );
        clearTimeout(timer);
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Gemini(${targetModel}) HTTP ${res.status}: ${errText.slice(0, 180)}`);
        }
        const json = await res.json();
        const text = (json.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? "").join("").trim();
        if (!text) {
          throw new Error(`Empty response from ${targetModel}`);
        }
        geminiModelCooldownUntil.delete(model);
        return { text, modelUsed: targetModel, apiKeyIndex: keyIndex + 1 };
      } catch (err) {
        clearTimeout(timer);
        lastError = err instanceof Error && err.name === "AbortError" ? new Error(`Gemini(${model}) timed out after ${timeoutMs}ms`) : err;
        const msg = lastError instanceof Error ? lastError.message : String(lastError);
        if (msg.includes("HTTP 404") || msg.includes('"code":404')) {
          geminiModelCooldownUntil.set(model, Date.now() + 60 * 60 * 1e3);
          break;
        }
        if (msg.includes("503") || msg.includes("UNAVAILABLE")) {
          geminiModelCooldownUntil.set(model, Date.now() + 60 * 1e3);
          break;
        }
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("All Gemini models and API keys failed.");
}
async function callGroqPlainText(systemPrompt, userPrompt, useSearchTool = false, timeoutMs = 14e3, jsonMode = false) {
  const groqKeys = getGroqKeys();
  if (groqKeys.length === 0) {
    throw new Error("No GROQ_API_KEY configured on the server.");
  }
  let lastError = null;
  for (const model of GROQ_MODEL_CASCADE) {
    const attachSearch = useSearchTool && model === "openai/gpt-oss-120b";
    for (let keyIdx = 0; keyIdx < groqKeys.length; keyIdx++) {
      const apiKey = groqKeys[keyIdx];
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const payload = {
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          temperature: 0.25,
          max_tokens: jsonMode ? 3500 : 1800
        };
        if (attachSearch) {
          payload.tools = [{ type: "browser_search" }];
        } else if (jsonMode) {
          payload.response_format = { type: "json_object" };
        }
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        clearTimeout(timeout);
        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`HTTP ${res.status}: ${errText.slice(0, 140)}`);
        }
        const json = await res.json();
        const rawContent = (json.choices?.[0]?.message?.content ?? "").trim();
        if (!rawContent) {
          throw new Error(`Empty response from ${model}`);
        }
        return { text: rawContent, modelUsed: model, usedSearch: attachSearch };
      } catch (err) {
        clearTimeout(timeout);
        lastError = err;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("All Groq models failed.");
}
async function callGroqTextJson(systemPrompt, userPrompt, useSearchTool = false, timeoutMs = 12e3) {
  const res = await callGroqPlainText(systemPrompt, userPrompt, useSearchTool, timeoutMs, !useSearchTool);
  const jsonMatch = res.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error(`No JSON object in ${res.modelUsed} response`);
  }
  const parsed = JSON.parse(jsonMatch[0]);
  return { data: parsed, modelUsed: res.modelUsed };
}
var VALID_NUTRIENT_KEYS = new Set(NUTRIENT_DEFINITIONS.map((d) => d.key));
var MICRO_SCHEMA_PROPERTIES = {
  vitaminAMcg: { type: Type.NUMBER },
  vitaminCMg: { type: Type.NUMBER },
  vitaminDMcg: { type: Type.NUMBER },
  vitaminEMg: { type: Type.NUMBER },
  vitaminKMcg: { type: Type.NUMBER },
  vitaminB1Mg: { type: Type.NUMBER },
  vitaminB2Mg: { type: Type.NUMBER },
  vitaminB3Mg: { type: Type.NUMBER },
  vitaminB5Mg: { type: Type.NUMBER },
  vitaminB6Mg: { type: Type.NUMBER },
  vitaminB7Mcg: { type: Type.NUMBER },
  vitaminB9Mcg: { type: Type.NUMBER },
  vitaminB12Mcg: { type: Type.NUMBER },
  calciumMg: { type: Type.NUMBER },
  ironMg: { type: Type.NUMBER },
  magnesiumMg: { type: Type.NUMBER },
  phosphorusMg: { type: Type.NUMBER },
  zincMg: { type: Type.NUMBER },
  copperMcg: { type: Type.NUMBER },
  manganeseMg: { type: Type.NUMBER },
  seleniumMcg: { type: Type.NUMBER },
  iodineMcg: { type: Type.NUMBER },
  chromiumMcg: { type: Type.NUMBER },
  molybdenumMcg: { type: Type.NUMBER }
};
async function compactCoachDayPipeline(input) {
  if (!hasSubstantiveCoachContent(input.messages)) {
    return { worthSaving: false, summary: "" };
  }
  const coachLabel = input.coachName?.trim() || "Coach";
  const transcript = input.messages.map((m) => `${m.role === "user" ? "User" : coachLabel}: ${m.content}`).join("\n");
  const prompt = `Review this coaching conversation between the user and ${coachLabel} from ${input.dateKey}.
Decide whether it contains genuinely important, durable information worth saving in long-term coaching memory \u2014 such as food allergies/dislikes, dietary rules, supplement protocol changes, recurring biomarker gaps, injuries, training schedule constraints, health symptoms, or lasting coaching decisions.
Ignore small talk, greetings ("hey", "hello"), simple acknowledgements ("thanks", "ok"), and trivial chatter with no lasting value.
- If NOTHING is worth keeping long-term, return {"worthSaving": false, "summary": ""}.
- If there IS lasting value, return {"worthSaving": true, "summary": "..."} containing ONLY the worthwhile facts in 1-3 crisp sentences, with zero emojis.

Transcript:
${transcript}`;
  try {
    const result = await callGeminiWithCascade((model) => ({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            worthSaving: { type: Type.BOOLEAN },
            summary: { type: Type.STRING }
          },
          required: ["worthSaving", "summary"]
        }
      }
    }));
    const parsed = JSON.parse(result.text);
    const cleanSummary = (parsed.summary ?? "").trim().slice(0, 1800);
    if (parsed.worthSaving && cleanSummary) {
      return { worthSaving: true, summary: cleanSummary };
    }
    return { worthSaving: false, summary: "" };
  } catch {
    try {
      const groqRes = await callGroqTextJson(
        "Filter coaching transcripts to keep only genuinely important long-term user facts in strict JSON with zero emojis.",
        prompt,
        false
      );
      const cleanSummary = (groqRes.data.summary ?? "").trim().slice(0, 1800);
      if (groqRes.data.worthSaving && cleanSummary) {
        return { worthSaving: true, summary: cleanSummary };
      }
      return { worthSaving: false, summary: "" };
    } catch {
      return { worthSaving: false, summary: "" };
    }
  }
}

// server/vercel/httpUtils.ts
var MAX_BODY_BYTES = 16 * 1024 * 1024;
function sendJson(res, statusCode, payload) {
  try {
    if (typeof res.status === "function" && typeof res.json === "function") {
      const statusRes = res.status(statusCode);
      if (statusRes && typeof statusRes.json === "function") {
        statusRes.json(payload);
        return;
      }
      res.json(payload);
      return;
    }
    const body = JSON.stringify(payload);
    res.statusCode = statusCode;
    if (typeof res.setHeader === "function") {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    if (typeof res.end === "function") {
      res.end(body);
    }
  } catch (err) {
    console.error("[sendJson error]", err);
    try {
      res.statusCode = statusCode;
      res.end(JSON.stringify(payload));
    } catch {
    }
  }
}
async function readJsonBody(req) {
  let preParsed;
  try {
    preParsed = req.body;
  } catch {
    preParsed = void 0;
  }
  if (preParsed !== void 0 && preParsed !== null) {
    if (typeof preParsed === "string") {
      try {
        const parsed = JSON.parse(preParsed);
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch {
        return {};
      }
    }
    if (Buffer.isBuffer(preParsed)) {
      try {
        const parsed = JSON.parse(preParsed.toString("utf8"));
        return parsed && typeof parsed === "object" ? parsed : {};
      } catch {
        return {};
      }
    }
    if (typeof preParsed === "object") {
      return preParsed;
    }
    return {};
  }
  if (typeof req[Symbol.asyncIterator] !== "function" || req.readableEnded || req.destroyed) {
    return {};
  }
  try {
    const chunks = [];
    let totalBytes = 0;
    for await (const chunk of req) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
      totalBytes += buf.length;
      if (totalBytes > MAX_BODY_BYTES) {
        throw new Error("Request payload exceeds maximum allowed size.");
      }
      chunks.push(buf);
    }
    const raw = Buffer.concat(chunks).toString("utf8").trim();
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

// server/vercel/coach-compact.ts
async function handler(req, res) {
  if (req.method !== "POST") {
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }
  try {
    const body = await readJsonBody(req);
    if (!body.dateKey || !Array.isArray(body.messages) || body.messages.length === 0) {
      sendJson(res, 400, { error: "dateKey and non-empty messages are required." });
      return;
    }
    const compacted = await compactCoachDayPipeline({
      dateKey: body.dateKey,
      messages: body.messages,
      coachName: typeof body.coachName === "string" ? body.coachName : void 0
    });
    sendJson(res, 200, compacted);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to compact chat history.";
    console.error("[Vercel Compact error]", message);
    sendJson(res, 502, { error: message });
  }
}
export {
  handler as default
};
