import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildImagePrompt, classifyTask, extractExactImageText, isImageGenerationIntent, selectGroqModel, selectGeminiModel, trimConversationHistory } from "../supabase/functions/chatmalik-chat/ai-routing.mjs";

const imageCases = [
  ["image", "anything", true],
  [null, "إنشاء صورة مكتب فخم باسم رستم", true],
  [null, "أنشئ لي صورة قصر على البحر", true],
  [null, "صورة مكتب باسم رستم بشكل فخم", true],
  [null, "Create an image of a luxury office", true],
  [null, "Please edit this photo", true],
  [null, "عدّل الصورة وخلي الخلفية بيضاء", true],
  [null, "احذف الشخص من الصورة", true],
  [null, "remove the person from this photo", true],
  [null, "ما رأيك بهذه الصورة؟", false],
  [null, "اشرح لي كيف تعمل الصور", false],
  [null, "أريد تعديل اشتراكي", false],
  [null, "اكتب لي تعديل على الرسالة الرسمية", false],
  [null, "Can you edit my account settings?", false],
];
for (const [tool, text, expected] of imageCases) {
  assert.equal(isImageGenerationIntent(tool, text), expected, String(text));
}
const prompt = buildImagePrompt("إنشاء صورة مكتب فخم باسم رستم بشكل فخم");
assert.match(prompt, /رستم/);
assert.match(prompt, /original image/);
assert.match(prompt, /بشكل فخم/);
assert.match(prompt, /app will typeset the exact requested name/);
assert.equal(extractExactImageText("إنشاء صورة مكتب فخم باسم رستم بشكل فخم"), "رستم");
assert.equal(extractExactImageText("صمم شعار مكتوب \u00abواتيلغرام\u00bb"), "واتيلغرام");
assert.equal(extractExactImageText("أنشئ صورة مكتب فخم بدون كتابة"), null);
assert.equal(classifyTask("حلل هذه الخطة خطوة بخطوة", false), "reasoning");
assert.equal(classifyTask("اكتب دالة JavaScript", false), "coding");
assert.equal(classifyTask("اكتب لي رسالة رسمية", false), "writing");
assert.equal(classifyTask("ترجم هذه الرسالة إلى الألمانية", false), "translation");
assert.equal(classifyTask("احسب 125 × 48", false), "math");
assert.equal(classifyTask("لخص هذا التقرير", false), "summarization");
assert.equal(classifyTask("ابحث عن آخر أخبار الطاقة الشمسية", false), "research");
assert.equal(classifyTask("", false), "general");
assert.equal(selectGeminiModel("reasoning"), "gemini-3.1-pro");
assert.equal(selectGeminiModel("coding"), "gemini-3.8-flash");
assert.equal(selectGeminiModel("general"), null);
assert.equal(classifyTask("ما في هذه الصورة؟", true), "vision");
assert.equal(selectGroqModel("reasoning"), "openai/gpt-oss-120b");
assert.equal(selectGroqModel("coding", { coding: "org/model-v2" }), "org/model-v2");
const edgeFunction = readFileSync(new URL("../supabase/functions/chatmalik-chat/index.ts", import.meta.url), "utf8");
assert.match(edgeFunction, /tools:\s*\[\{\s*google_search:\s*\{\}\s*\}\]/);
assert.match(edgeFunction, /body\?\.tool === "web"/);
assert.match(edgeFunction, /groundingMetadata\?\.groundingChunks/);
assert.match(edgeFunction, /name: "save_my_memory"/);
assert.match(edgeFunction, /explicitRequest/);
assert.match(edgeFunction, /onConflict: "user_id"/);
assert.match(edgeFunction, /const groundedReply = searchText \+ sourceList/);
assert.match(edgeFunction, /client-side confirmation flag is not proof of payment/);
assert.match(edgeFunction, /توليد الفيديو غير متاح مؤقتاً/);
assert.doesNotMatch(edgeFunction, /estimated_cost_usd/);

const history = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "message-" + i + "-".repeat(20) }));
const bounded = trimConversationHistory(history, { maxMessages: 20, maxChars: 2000, maxMessageChars: 300 });
assert.equal(bounded.length, 20);
assert.match(bounded.at(-1).content, /message-29/);
assert.ok(bounded.reduce((sum, item) => sum + item.content.length, 0) <= 2000);
const activeChatUi = readFileSync(new URL("../v2/app.js", import.meta.url), "utf8");
const activeChatHtml = readFileSync(new URL("../v2/index.html", import.meta.url), "utf8");
assert.match(activeChatHtml, /id="toolMode"/);
assert.match(activeChatHtml, /id="assistantStyle"/);
assert.match(activeChatHtml, /id="answerLength"/);
assert.match(activeChatUi, /preferences:\{style:assistantStyle,length:answerLength\}/);
assert.match(activeChatUi, /overlay_text/);
assert.match(activeChatHtml, /value="video" disabled/);
assert.doesNotMatch(activeChatUi, /allow_paid_video/);
assert.doesNotMatch(activeChatUi, /0\\.025|Video generation may incur a charge/);
assert.match(edgeFunction, /isImageGenerationIntent\(body\?\.tool, latestUserText\)/);
assert.match(edgeFunction, /imageAttachments\.length \?\s*"تعذر تعديل الصورة/);
assert.match(edgeFunction, /overlay_text: exactOverlayText/);
assert.match(edgeFunction, /image_verified: imageVerified/);
console.log("AI routing tests passed (expanded image intent regression suite).");
