import { useCallback, useEffect, useRef, useState } from "react";

const RECOGNITION_LANGUAGES = {
  "mr-IN": "Marathi",
  "hi-IN": "Hindi",
  "en-IN": "English (India)",
};

function getRecognitionConstructor() {
  if (typeof window === "undefined") return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function getRecognitionErrorMessage(error) {
  switch (error) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission was denied. Allow microphone access and try again.";
    case "no-speech":
      return "No speech was detected. Try speaking again.";
    case "audio-capture":
      return "No microphone was found. Connect a microphone and try again.";
    case "network":
      return "Speech recognition is unavailable because of a network error.";
    default:
      return "Speech recognition stopped unexpectedly. You can still type your command.";
  }
}

export default function useVoiceRecognition(language) {
  const recognitionRef = useRef(null);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const Recognition = getRecognitionConstructor();

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        recognitionRef.current = null;
        setIsListening(false);
      }
    } else {
      setIsListening(false);
    }
  }, []);

  const startListening = useCallback(() => {
    const RecognitionConstructor = getRecognitionConstructor();
    if (!RecognitionConstructor) {
      setError("Speech recognition is not supported in this browser. Type your command instead.");
      return false;
    }

    setError("");
    setTranscript("");
    try {
      const recognition = new RecognitionConstructor();
      recognition.lang = RECOGNITION_LANGUAGES[language]
        ? language
        : "en-IN";
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event) => {
        const text = Array.from(event.results || [])
          .map((result) => result[0]?.transcript || "")
          .join(" ")
          .trim();
        setTranscript(text);
      };
      recognition.onerror = (event) => {
        setError(getRecognitionErrorMessage(event.error));
        setIsListening(false);
      };
      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };
      recognitionRef.current = recognition;
      recognition.start();
      return true;
    } catch (recognitionError) {
      recognitionRef.current = null;
      setIsListening(false);
      setError(
        recognitionError?.name === "NotAllowedError"
          ? getRecognitionErrorMessage("not-allowed")
          : "Could not start speech recognition. Type your command instead."
      );
      return false;
    }
  }, [language]);

  useEffect(
    () => () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          recognitionRef.current = null;
        }
      }
    },
    []
  );

  return {
    error,
    isListening,
    isSupported: Boolean(Recognition),
    setError,
    setTranscript,
    startListening,
    stopListening,
    transcript,
  };
}

export { getRecognitionErrorMessage };
