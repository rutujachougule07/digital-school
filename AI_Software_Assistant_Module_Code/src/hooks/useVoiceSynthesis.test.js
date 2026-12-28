import { act, renderHook } from "@testing-library/react";
import useVoiceSynthesis from "./useVoiceSynthesis";

class MockUtterance {
  constructor(text) {
    this.text = text;
  }
}

describe("useVoiceSynthesis", () => {
  const originalUtterance = window.SpeechSynthesisUtterance;
  const originalSynthesis = window.speechSynthesis;

  afterEach(() => {
    if (originalUtterance === undefined) {
      delete window.SpeechSynthesisUtterance;
    } else {
      window.SpeechSynthesisUtterance = originalUtterance;
    }
    if (originalSynthesis === undefined) {
      delete window.speechSynthesis;
    } else {
      Object.defineProperty(window, "speechSynthesis", {
        configurable: true,
        value: originalSynthesis,
      });
    }
  });

  function setSpeechApi(api) {
    window.SpeechSynthesisUtterance = MockUtterance;
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: api,
    });
  }

  it("speaks in the selected language and can stop speech", () => {
    const api = {
      cancel: jest.fn(),
      getVoices: () => [{ lang: "hi-IN" }],
      speak: jest.fn(),
    };
    setSpeechApi(api);
    const { result } = renderHook(() => useVoiceSynthesis());

    act(() => {
      result.current.speak("नमस्ते", "hi-IN");
    });
    expect(api.speak).toHaveBeenCalledTimes(1);
    expect(api.speak.mock.calls[0][0].lang).toBe("hi-IN");

    act(() => {
      result.current.stopSpeaking();
    });
    expect(api.cancel).toHaveBeenCalled();
  });

  it("keeps text fallback and gives a notice when a Marathi voice is unavailable", () => {
    setSpeechApi({
      cancel: jest.fn(),
      getVoices: () => [],
      speak: jest.fn(),
    });
    const { result } = renderHook(() => useVoiceSynthesis());

    act(() => {
      result.current.speak("उत्तर", "mr-IN");
    });

    expect(result.current.notice).toMatch(/Marathi voice is unavailable/i);
  });

  it("uses available Marathi, Hindi, and English voices and applies playback speed", () => {
    const voices = [
      { lang: "mr-IN" },
      { lang: "hi-IN" },
      { lang: "en-US" },
    ];
    const api = {
      cancel: jest.fn(),
      getVoices: () => voices,
      speak: jest.fn(),
    };
    setSpeechApi(api);
    const { result } = renderHook(() => useVoiceSynthesis());

    act(() => {
      result.current.speak("मराठी", "mr-IN", 0.8);
      result.current.speak("हिंदी", "hi-IN", 1.1);
      result.current.speak("English", "en-IN", 1.3);
    });

    expect(api.speak.mock.calls.map(([utterance]) => utterance.voice.lang)).toEqual([
      "mr-IN",
      "hi-IN",
      "en-US",
    ]);
    expect(api.speak.mock.calls.map(([utterance]) => utterance.rate)).toEqual([
      0.8,
      1.1,
      1.3,
    ]);
  });

  it("supports pause and resume without losing the utterance", () => {
    const api = {
      cancel: jest.fn(),
      getVoices: () => [{ lang: "en-IN" }],
      pause: jest.fn(),
      resume: jest.fn(),
      speak: jest.fn(),
      speaking: true,
      paused: false,
    };
    setSpeechApi(api);
    const { result } = renderHook(() => useVoiceSynthesis());

    act(() => {
      result.current.speak("Lesson", "en-IN");
      result.current.pauseSpeaking();
    });
    expect(api.pause).toHaveBeenCalled();
    expect(result.current.isPaused).toBe(true);

    api.paused = true;
    act(() => result.current.resumeSpeaking());
    expect(api.resume).toHaveBeenCalled();
    expect(result.current.isPaused).toBe(false);
  });

  it("reports unavailable speech synthesis without throwing", () => {
    delete window.SpeechSynthesisUtterance;
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: undefined,
    });
    const { result } = renderHook(() => useVoiceSynthesis());

    act(() => {
      result.current.speak("Text is available", "en-IN");
    });

    expect(result.current.error).toMatch(/text response is still available/i);
  });
});
