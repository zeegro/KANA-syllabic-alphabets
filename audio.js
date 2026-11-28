let kanaSpeechRequest = 0;
let kanaSpeechTimer = null;
let activeKanaUtterance = null;
let japaneseSpeechVoice = null;

function refreshJapaneseSpeechVoice() {
  if (!('speechSynthesis' in window)) return;
  const voices = window.speechSynthesis.getVoices();
  japaneseSpeechVoice = voices.find(voice => voice.lang.toLowerCase() === 'ja-jp')
    || voices.find(voice => voice.lang.toLowerCase().startsWith('ja'))
    || null;
}

if ('speechSynthesis' in window) {
  refreshJapaneseSpeechVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshJapaneseSpeechVoice);
}

function speakKana(kana) {
  if (!('speechSynthesis' in window) || !kana || state.volume <= 0) return;

  const synth = window.speechSynthesis;
  const requestId = ++kanaSpeechRequest;
  const wasSpeaking = !!activeKanaUtterance || synth.speaking || synth.pending;

  if (kanaSpeechTimer !== null) {
    clearTimeout(kanaSpeechTimer);
    kanaSpeechTimer = null;
  }
  if (wasSpeaking) synth.cancel();

  kanaSpeechTimer = setTimeout(() => {
    if (requestId !== kanaSpeechRequest) return;
    kanaSpeechTimer = null;

    refreshJapaneseSpeechVoice();
    const utterance = new SpeechSynthesisUtterance(kana);
    utterance.lang = 'ja-JP';
    utterance.rate = 0.95;
    utterance.pitch = 1;
    utterance.volume = Math.min(1, Math.max(0, state.volume));
    if (japaneseSpeechVoice) utterance.voice = japaneseSpeechVoice;

    const clearActiveUtterance = () => {
      if (requestId === kanaSpeechRequest) activeKanaUtterance = null;
    };
    utterance.onend = clearActiveUtterance;
    utterance.onerror = clearActiveUtterance;

    activeKanaUtterance = utterance;
    synth.speak(utterance);
    if (synth.paused) synth.resume();
  }, wasSpeaking ? 70 : 0);
}
