import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const sendStart = html.indexOf('async function sendMessage()');
const sendEnd = html.indexOf('/* Attachments, camera capture', sendStart);
if (sendStart < 0 || sendEnd < 0) throw new Error('Could not locate sendMessage() boundaries.');
const send = html.slice(sendStart, sendEnd);
const consentGuard = send.indexOf('if(!aiProcessingConsentGranted())');
const upload = send.indexOf('uploadPendingFiles');
const save = send.indexOf(".from('messages').insert");
const createConversation = send.indexOf('newConversation()');
if (consentGuard < 0) throw new Error('AI consent guard is missing from sendMessage().');
if (upload < 0 || consentGuard > upload) throw new Error('AI consent must be checked before uploading attachments.');
if (save < 0 || consentGuard > save) throw new Error('AI consent must be checked before saving the prompt.');
if (createConversation < 0 || consentGuard > createConversation) throw new Error('AI consent must be checked before creating a conversation.');
for (const marker of [
  'aiProcessingConsentPanel',
  'aiProcessingConsentAllow',
  'aiProcessingConsentDeny',
  'aiProcessingConsentButton',
  'AI_PROCESSING_CONSENT_KEY',
  'function requestAiProcessingConsent()',
  'function setAIProcessingConsent(granted)',
  'Groq',
  'Google Gemini',
  'Cloudflare',
  'OCTOPUS',
]) {
  if (!html.includes(marker)) throw new Error('Missing AI consent UI or disclosure marker: ' + marker);
}
console.log('AI consent guard test passed: no prompt, attachment upload or conversation is sent/saved before affirmative consent.');
