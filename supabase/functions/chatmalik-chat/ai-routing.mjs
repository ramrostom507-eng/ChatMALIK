export function isImageGenerationIntent(tool, text) {
  if (tool === "image") return true;
  const value = typeof text === "string" ? text.trim() : "";
  if (!value) return false;
  const explicitCreation = /(?:أنشئ|انشئ|إنشاء|انشاء|اصنع|صمّم|صمم|ولّد|ولد|توليد|ارسم|ارسملي|اعمل|اعمللي|جهّز|جهز|generate|create|make|draw|design|render|créer|générer|dessine|erstelle|generiere|crear|generar|dibuja|crea|oluştur|üret|создай|сгенерируй)\s*(?:لي\s*)?(?:لي\s*)?(?:صورة|صوره|صور|رسم|تصميم|image|picture|photo|illustration|bild|imagen|foto|görsel|resim|изображение|картинку)/i;
  const englishCreate = /(?:create|generate|make|draw|design|render)\s+(?:an?\s+)?(?:image|picture|photo|illustration)/i;
  const explicitImageAction = /(?:صورة|صوره|image|picture|photo|bild|imagen|foto|görsel|resim)\s*(?:of|لـ|عن|ل|بـ|باسم|بعنوان|مكتوب|with|for|of a|of an)?\s*.{2,100}(?:باسم|بعنوان|مكتوب|logo|poster|banner|wallpaper|design|تصميم|مكتب|غرفة|شعار|ملصق)/i;
  // Editing intent must explicitly refer to an image; "edit" or "تعديل" alone is too broad.
  const imageNoun = "(?:الصورة(?:\s+المرفقة)?|الصوره|صورتي|صورة|image|photo|picture|attached\s+image|this\s+photo)";
  const editVerb = "(?:عدّل|عدل|تعديل|حرّر|حرر|حسّن|حسن|ادمج|احذف|أزل|ازيل|edit|modify|enhance|combine|merge|remove|modifier|bearbeiten|editar|modificar)";
  const editAction = new RegExp("(?:" + editVerb + ").{0,80}(?:" + imageNoun + ")|(?:" + imageNoun + ").{0,80}(?:" + editVerb + ")", "i");
  const standaloneRequest = /(?:صورة|صوره|image|picture|photo)\s+(?:مكتب|غرفة|منزل|شعار|واجهة|تصميم|شخصية|منظر|office|room|house|logo|portrait|landscape)(?:$|\s|[،,.!?])/i;
  return explicitCreation.test(value) || englishCreate.test(value) || explicitImageAction.test(value) || editAction.test(value) || standaloneRequest.test(value);
}

export function buildImagePrompt(userText) {
  const request = userText.trim().slice(0, 4000);
  const name = request.match(/(?:^|\s)باسم\s+(.+?)(?:\s+(?:بشكل|مع|على|داخل|في|بخلفية)|[،,.!?]|$)/i)?.[1]?.trim();
  const exactText = name ? "\nThe app will typeset the exact requested name after image generation: \"" + name + "\". Do not draw any letters or pseudo-text yourself; leave a clean, unobstructed nameplate area near the lower center." : "";
  return [
    "Create one original image that follows the user's request literally.",
    "Do not substitute an unrelated stock scene, generic image, or different subject.",
    "Preserve every named person, place, brand, object, and requested visual detail.",
    "Use a premium, polished, professional visual style only where requested.",
    "Do not add flags, logos, watermarks, labels, lettering, numbers, or decorative symbols unless the user explicitly requested them.",
    exactText,
    "User's original request (preserve its meaning and all details):",
    request,
  ].filter(Boolean).join("\n");
}

export function classifyTask(text, hasImage) {
  if (hasImage) return "vision";
  const value = typeof text === "string" ? text.trim() : "";
  if (!value) return "general";
  if (/(?:اكتب\s+(?:كود|دالة|برنامج|سكريبت)|برمج|برمجة|كود|دالة|سكريبت|خطأ برمجي|debug|refactor|implement|code|function|class|sql|typescript|javascript|python|java|rust|compiler|stack trace|syntax error)/i.test(value)) return "coding";
  if (/(?:ترجم|ترجمة|ترجملي|translate|translation|traduis|traduction|übersetz|übersetzung|traduce|traducción|çevir|переведи|翻译|翻訳)/i.test(value)) return "translation";
  if (/(?:احسب|حساب|كم يساوي|معادلة|رياضيات|اشتقاق|تكامل|احسبلي|calculate|compute|equation|algebra|calculus|mathematics|math problem)/i.test(value)) return "math";
  if (/(?:لخّص|لخص|تلخيص|اختصر|ملخص|summari[sz]e|summary|résume|zusammenfass|resumen|özetle)/i.test(value)) return "summarization";
  if (/(?:اكتب لي|اكتب رسالة|صياغة|حرر نص|حسّن الصياغة|رسالة رسمية|مقال|منشور|write me|draft|compose|rewrite|proofread|polish this text|email|cover letter)/i.test(value)) return "writing";
  if (/(?:ابحث|بحث عن|مصادر|آخر الأخبار|ما الجديد|تحقق من|قارن الأسعار|find sources|research|look up|latest news|current information|verify online)/i.test(value)) return "research";
  if (/(?:حلّل|حلل|قارن|استنتج|برهن|خطوة بخطوة|بالتفصيل|لماذا|كيف يمكن|خطة|استراتيجية|reason|analy[sz]e|compare|prove|derive|step by step|architecture|trade.?off)/i.test(value)) return "reasoning";
  return "general";
}

export function selectGroqModel(task, configured = {}) {
  const defaults = {
    general: "openai/gpt-oss-120b",
    reasoning: "openai/gpt-oss-120b",
    coding: "openai/gpt-oss-120b",
    vision: "qwen/qwen3.8-27b",
    translation: "openai/gpt-oss-120b",
    writing: "openai/gpt-oss-120b",
    math: "openai/gpt-oss-120b",
    summarization: "openai/gpt-oss-120b",
    research: "openai/gpt-oss-120b",
  };
  const candidate = typeof configured[task] === "string" ? configured[task].trim() : "";
  if (candidate && /^[a-zA-Z0-9._/-]{3,120}$/.test(candidate)) return candidate;
  return defaults[task] || defaults.general;
}


export function trimConversationHistory(rows, options = {}) {
  const maxMessages = Number.isInteger(options.maxMessages) ? Math.max(1, Math.min(40, options.maxMessages)) : 24;
  const maxChars = Number.isInteger(options.maxChars) ? Math.max(1000, Math.min(80000, options.maxChars)) : 48000;
  const maxMessageChars = Number.isInteger(options.maxMessageChars) ? Math.max(500, Math.min(12000, options.maxMessageChars)) : 8000;
  const source = Array.isArray(rows) ? rows.slice(-maxMessages) : [];
  const selected = [];
  let remaining = maxChars;
  for (let index = source.length - 1; index >= 0; index--) {
    const row = source[index] || {};
    const content = typeof row.content === "string" ? row.content : "";
    const allowance = Math.min(maxMessageChars, remaining);
    if (allowance <= 0) break;
    selected.unshift({ role: row.role === "assistant" ? "assistant" : "user", content: content.slice(-allowance) });
    remaining -= Math.min(content.length, allowance);
  }
  return selected;
}


export function selectGeminiModel(task, configured = {}) {
  if (task === "reasoning") return configured.reasoning?.trim() || "gemini-3.1-pro";
  if (task === "coding") return configured.coding?.trim() || "gemini-3.8-flash";
  return null;
}


export function extractExactImageText(userText) {
  const request = typeof userText === "string" ? userText.trim() : "";
  if (!request) return null;

  const patterns = [
    /(?:^|\s)باسم\s+(.+?)(?=\s+(?:بشكل|مع|على|داخل|في|بخلفية)|[،,.!?؛\n]|$)/u,
    /(?:مكتوب(?:ة)?|النص(?: هو)?|اكتب)\s*[«"']([^»"']{1,80})[»"']/u,
    /(?:with text|text reads|saying)\s*["']([^"']{1,80})["']/i,
  ];

  for (const pattern of patterns) {
    const match = request.match(pattern);
    const value = match?.[1]?.trim();
    if (value) return value.slice(0, 80);
  }
  return null;
}
