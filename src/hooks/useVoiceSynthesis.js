import { useCallback, useEffect, useRef, useState } from "react";

const LANGUAGE_NAMES = {
  "mr-IN": "Marathi",
  "hi-IN": "Hindi",
  "en-IN": "English",
};

function getSpeechApi() {
  if (typeof window === "undefined") return null;
  if (
    !window.speechSynthesis ||
    typeof window.SpeechSynthesisUtterance !== "function"
  ) {
    return null;
  }
  return {
    synthesis: window.speechSynthesis,
    Utterance: window.SpeechSynthesisUtterance,
  };
}

function findVoice(voices, language) {
  const baseLanguage = language.split("-")[0].toLowerCase();
  return (
    voices.find((voice) => voice.lang?.toLowerCase() === language.toLowerCase()) ||
    voices.find((voice) => voice.lang?.toLowerCase().startsWith(`${baseLanguage}-`)) ||
    null
  );
}

export default function useVoiceSynthesis() {
  const utteranceRef = useRef(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const stopSpeaking = useCallback(() => {
    const api = getSpeechApi();
    if (api) api.synthesis.cancel();
    utteranceRef.current = null;
    setIsSpeaking(false);
    setIsPaused(false);
  }, []);

  const pauseSpeaking = useCallback(() => {
    const api = getSpeechApi();
    if (!api || !utteranceRef.current || !api.synthesis.speaking) return;
    api.synthesis.pause();
    setIsPaused(true);
  }, []);

  const resumeSpeaking = useCallback(() => {
    const api = getSpeechApi();
    if (!api || !utteranceRef.current || !api.synthesis.paused) return;
    api.synthesis.resume();
    setIsPaused(false);
  }, []);

  const speak = useCallback((text, language, rate = 1) => {
    const api = getSpeechApi();
    if (!api) {
      setError("Speech output is not supported in this browser. The text response is still available.");
      return false;
    }
    if (typeof text !== "string" || !text.trim()) return false;

    try {
      api.synthesis.cancel();
      setError("");
      setNotice("");
      const utterance = new api.Utterance(text);
      utterance.lang = LANGUAGE_NAMES[language] ? language : "en-IN";
      utterance.rate = Math.min(2, Math.max(0.5, Number(rate) || 1));
      const voice = findVoice(api.synthesis.getVoices(), utterance.lang);
      if (voice) {
        utterance.voice = voice;
      } else {
        setNotice(
          `A ${LANGUAGE_NAMES[utterance.lang]} voice is unavailable. The browser's default voice will be used if available.`
        );
      }
      utterance.onstart = () => {
        setIsSpeaking(true);
        setIsPaused(false);
      };
      utterance.onpause = () => setIsPaused(true);
      utterance.onresume = () => setIsPaused(false);
      utterance.onend = () => {
        utteranceRef.current = null;
        setIsSpeaking(false);
        setIsPaused(false);
      };
      utterance.onerror = () => {
        utteranceRef.current = null;
        setIsSpeaking(false);
        setIsPaused(false);
        setError("The browser could not speak this response. The text remains available.");
      };
      utteranceRef.current = utterance;
      api.synthesis.speak(utterance);
      return true;
    } catch {
      utteranceRef.current = null;
      setIsSpeaking(false);
      setIsPaused(false);
      setError("The browser could not speak this response. The text remains available.");
      return false;
    }
  }, []);

  useEffect(
    () => () => {
      const api = getSpeechApi();
      if (api) api.synthesis.cancel();
    },
    []
  );

  return {
    error,
    isPaused,
    isSpeaking,
    notice,
    pauseSpeaking,
    resumeSpeaking,
    speak,
    stopSpeaking,
  };
}

export { findVoice };
