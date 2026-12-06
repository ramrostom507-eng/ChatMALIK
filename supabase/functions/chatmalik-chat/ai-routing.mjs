export type TaskKind = "general" | "reasoning" | "coding" | "vision";

export function isImageGenerationIntent(tool: unknown, text: unknown): boolean {
  if (tool === "image") return true;
  const value = typeof text === "string" ? text.trim() : "";
  if (!value) return false;

  const explicitCreation = /(?:أنشئ|انشئ|إنشاء|انشاء|اصنع|صمّم|صمم|ولّد|ولد|توليد|ارسم|ارسملي|اعمل|اعمللي|جهّز|جهز|generate|create|make|draw|design|render|créer|générer|dessine|erstelle|generiere|crear|generar|dibuja|crea|oluştur|üret|создай|сгенерируй)\s*(?:لي\s*)?(?:لي\s*)?(?:صورة|صوره|صور|صوره|رسم|تصميم|image|picture|photo|illustration|bild|imagen|imágen|foto|görsel|resim|изображение|картинку)/i;
  const explicitImageAction = /(?:صورة|صوره|image|picture|photo|bild|imagen|foto|görsel|resim)\s*(?:of|لـ|عن|ل|بـ|باسم|بعنوان|with|for|of a|of an)?\s*.{2,100}\b(?:باسم|بعنوان|مكتوب|logo|poster|banner|wallpaper|design|تصميم|مكتب|غرفة|شعار|ملصق)/i;
  const editAction = /(?:عدّل|عدل|تعديل|حرّر|حرر|حسّن|حسن|ادمج|احذف من الصورة|أزل من الصورة|ازيل من الصورة|edit|modify|enhance|combine|merge|remove from (?:the )?image|modifier|bearbeiten|editar|modificar)/i;
  const standaloneRequest = /(?:صورة|صوره|image|picture|photo)\s+(?:مكتب|غرفة|منزل|شعار|واجهة|تصميم|شخصية|منظر|office|room|house|logo|portrait|landscape)\b/i;
  return explicitCreation.test(value) || explicitImageAction.test(value) || editAction.test(value) || standaloneRequest.test(value);
}

export function buildImagePrompt(userText: string): string {
  const request = userText.trim().slice(0, 4000);
  const name = request.match(/\bباسم\s+([^،,.!?\n]{1,60})/i)?.[1]?.trim();
  const exactText = name ? `\nThe exact visible name/text must be written exactly as follows, without translation or spelling changes: "${name}". Make it legible and prominent.` : "";
  return [
    "Create one original image that follows the user's request literally.",
    "Do not substitute an unrelated stock scene, generic image, or different subject.",
    "Preserve every named person, place, brand, object, and requested visual detail.",
    "Use a premium, polished, professional visual style only where requested.",
    exactText,
    "User's original request (preserve its meaning and all details):",
    request,
  ].filter(Boolean).join("\n");
}

export function classifyTask(text: unknown, hasImage: boolean): TaskKind {
  if (hasImage) return "vision";
  const value = typeof text === "string" ? text : "";
  if (/(?:اكتب|عدّل|عدل|اصلح|أصلح|debug|refactor|implement|code|function|class|sql|typescript|javascript|python|برمج|كود|دالة|خطأ برمجي)/i.test(value)) return "coding";
  if (/(?:حلّل|حلل|قارن|استنتج|برهن|خطوة بخطوة|بالتفصيل|لماذا|كيف يمكن|خطة|استراتيجية|reason|analy[sz]e|compare|prove|derive|step by step|architecture|trade.?off)/i.test(value)) return "reasoning";
  return "general";
}

export function selectGroqModel(
  task: TaskKind,
  configured: Partial<Record<TaskKind, string | undefined>> = {},
): string {
  const defaults: Record<TaskKind, string> = {
    general: "openai/gpt-oss-120b",
    reasoning: "openai/gpt-oss-120b",
    coding: "openai/gpt-oss-120b",
    vision: "qwen/qwen3.8-27b",
  };
  const candidate = configured[task]?.trim();
  return candidate && /^[a-zA-Z0-9._/-]{3,120}$/.test(candidate) ? candidate : defaults[task];
}
