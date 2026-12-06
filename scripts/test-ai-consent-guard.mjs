import { readFile } from 'node:fs/promises';

const rootHtml = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const rootStart = rootHtml.indexOf('async function sendMessage()');
const rootEnd = rootHtml.indexOf('/* Attachments, camera capture', rootStart);
if (rootStart < 0 || rootEnd < 0) throw new Error('Could not locate root sendMessage() boundaries.');
const rootSend = rootHtml.slice(rootStart, rootEnd);
const rootGuard = rootSend.indexOf('if(!aiProcessingConsentGranted())');
if (rootGuard < 0) throw new Error('Root AI consent guard is missing.');
for (const marker of ['uploadPendingFiles', ".from('messages').insert", 'newConversation()']) {
  const operation = rootSend.indexOf(marker);
  if (operation < 0 || rootGuard > operation) throw new Error('Root AI consent must precede ' + marker + '.');
}
for (const marker of ['aiProcessingConsentPanel','aiProcessingConsentAllow','aiProcessingConsentDeny','aiProcessingConsentButton','AI_PROCESSING_CONSENT_KEY','Groq','Google Gemini','Cloudflare','OCTOPUS']) {
  if (!rootHtml.includes(marker)) throw new Error('Missing root AI consent marker: ' + marker);
}

const v2Html = await readFile(new URL('../v2/index.html', import.meta.url), 'utf8');
const v2App = await readFile(new URL('../v2/app.js', import.meta.url), 'utf8');
const v2Start = v2App.indexOf('async function sendMessage(fromVoice=false)');
const v2End = v2App.indexOf('function renderPendingFiles()', v2Start);
if (v2Start < 0 || v2End < 0) throw new Error('Could not locate v2 sendMessage() boundaries.');
const v2Send = v2App.slice(v2Start, v2End);
const v2Guard = v2Send.indexOf('if(!aiProcessingConsentGranted())');
const v2Upload = v2Send.indexOf('uploadFiles(');
const v2Create = v2Send.indexOf('createConversation()');
if (v2Guard < 0 || v2Guard > v2Upload || v2Guard > v2Create) throw new Error('v2 AI consent must precede conversation creation and attachment upload.');
for (const marker of ['aiConsentModal','aiConsentAllow','aiConsentDeny','aiConsentSettings']) {
  if (!v2Html.includes(marker)) throw new Error('Missing v2 AI consent UI marker: ' + marker);
}
if (!v2App.includes("const AI_PROCESSING_CONSENT_KEY='chatmalik-ai-processing-consent-v1'")) throw new Error('v2 must use the shared AI consent key.');
console.log('AI consent regression test passed for root and v2: prompts and attachments are blocked before affirmative consent.');
