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
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const stopSpeaking = useCallback(() => {
    const api = getSpeechApi();
    if (api) api.synthesis.cancel();
    utteranceRef.current = null;
    setIsSpeaking(false);
  }, []);

  const speak = useCallback((text, language) => {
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
      const voice = findVoice(api.synthesis.getVoices(), utterance.lang);
      if (voice) {
        utterance.voice = voice;
      } else if (utterance.lang === "mr-IN") {
        setNotice("A Marathi voice is not installed. The browser's default voice will be used if available.");
      }
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        utteranceRef.current = null;
        setIsSpeaking(false);
      };
      utterance.onerror = () => {
        utteranceRef.current = null;
        setIsSpeaking(false);
        setError("The browser could not speak this response. The text remains available.");
      };
      utteranceRef.current = utterance;
      api.synthesis.speak(utterance);
      return true;
    } catch {
      utteranceRef.current = null;
      setIsSpeaking(false);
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

  return { error, isSpeaking, notice, speak, stopSpeaking };
}

export { findVoice };
