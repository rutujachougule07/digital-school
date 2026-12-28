import { act, renderHook } from "@testing-library/react";
import useVoiceRecognition from "./useVoiceRecognition";

class MockSpeechRecognition {
  static latest;

  constructor() {
    MockSpeechRecognition.latest = this;
  }

  start() {
    if (this.onstart) this.onstart();
  }

  stop() {
    if (this.onend) this.onend();
  }

  abort() {
    if (this.onend) this.onend();
  }
}

describe("useVoiceRecognition", () => {
  const originalSpeechRecognition = window.SpeechRecognition;
  const originalWebkitSpeechRecognition = window.webkitSpeechRecognition;

  afterEach(() => {
    if (originalSpeechRecognition === undefined) {
      delete window.SpeechRecognition;
    } else {
      window.SpeechRecognition = originalSpeechRecognition;
    }
    if (originalWebkitSpeechRecognition === undefined) {
      delete window.webkitSpeechRecognition;
    } else {
      window.webkitSpeechRecognition = originalWebkitSpeechRecognition;
    }
  });

  it("uses the chosen language and exposes recognized speech", () => {
    window.SpeechRecognition = MockSpeechRecognition;
    const { result } = renderHook(() => useVoiceRecognition("mr-IN"));

    act(() => {
      result.current.startListening();
    });

    expect(result.current.isListening).toBe(true);
    expect(result.current.isSupported).toBe(true);
    expect(MockSpeechRecognition.latest.lang).toBe("mr-IN");
    act(() => {
      MockSpeechRecognition.latest.onresult({
        results: [[{ transcript: "माझी उपस्थिती दाखवा" }]],
      });
    });
    expect(result.current.transcript).toBe("माझी उपस्थिती दाखवा");
  });

  it("stops listening and exposes speech recognition errors", () => {
    window.SpeechRecognition = MockSpeechRecognition;
    const { result } = renderHook(() => useVoiceRecognition("hi-IN"));

    act(() => {
      result.current.startListening();
    });
    act(() => {
      result.current.stopListening();
    });
    expect(result.current.isListening).toBe(false);
    expect(MockSpeechRecognition.latest.lang).toBe("hi-IN");
  });

  it("provides text fallback when the browser does not support recognition", () => {
    delete window.SpeechRecognition;
    delete window.webkitSpeechRecognition;
    const { result } = renderHook(() => useVoiceRecognition("en-IN"));

    act(() => {
      result.current.startListening();
    });

    expect(result.current.isSupported).toBe(false);
    expect(result.current.error).toMatch(/not supported/i);
  });

  it("handles microphone permission denial", () => {
    class DeniedRecognition extends MockSpeechRecognition {
      start() {
        if (this.onerror) this.onerror({ error: "not-allowed" });
      }
    }
    window.SpeechRecognition = DeniedRecognition;
    const { result } = renderHook(() => useVoiceRecognition("en-IN"));

    act(() => {
      result.current.startListening();
    });

    expect(result.current.isListening).toBe(false);
    expect(result.current.error).toMatch(/permission was denied/i);
  });

  it("reports an unrecognized speech error", () => {
    window.SpeechRecognition = MockSpeechRecognition;
    const { result } = renderHook(() => useVoiceRecognition("en-IN"));
    act(() => {
      result.current.startListening();
      MockSpeechRecognition.latest.onerror({ error: "no-speech" });
    });
    expect(result.current.error).toMatch(/no speech was detected/i);
  });
});
