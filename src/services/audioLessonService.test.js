import {
  AudioLessonServiceError,
  generateAudioLessonScript,
  listPublishedAudioLessons,
  saveAudioLesson,
} from "./audioLessonService";

jest.mock("../firebase", () => ({ auth: null }));

describe("audio lesson client service", () => {
  const user = { getIdToken: jest.fn().mockResolvedValue("verified-id-token") };

  beforeEach(() => {
    jest.clearAllMocks();
    user.getIdToken.mockResolvedValue("verified-id-token");
  });

  it("sends a Firebase ID token and source content to the secure script endpoint", async () => {
    const fetcher = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, script: "Generated lesson." }),
    });

    await expect(
      generateAudioLessonScript(
        { className: "Class V", subject: "Maths" },
        "Trusted lesson source.",
        { authInstance: { currentUser: user }, fetcher }
      )
    ).resolves.toBe("Generated lesson.");
    expect(fetcher).toHaveBeenCalledWith(
      "/api/audio-lessons?action=generate",
      expect.objectContaining({
        method: "POST",
        headers: {
          Authorization: "Bearer verified-id-token",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "generate",
          lesson: { className: "Class V", subject: "Maths" },
          sourceContent: "Trusted lesson source.",
        }),
      })
    );
  });

  it("fails closed when no authenticated Firebase user is available", async () => {
    const fetcher = jest.fn();
    await expect(
      saveAudioLesson(
        { title: "Test", script: "Text" },
        undefined,
        { authInstance: null, fetcher }
      )
    ).rejects.toMatchObject({
      name: "AudioLessonServiceError",
      code: "AUTH_REQUIRED",
      status: 401,
    });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("requests only published lessons with encoded class filters", async () => {
    const fetcher = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, lessons: [{ id: "one" }] }),
    });

    await expect(
      listPublishedAudioLessons(
        { className: "Class V", division: "A", subject: "Math & Science" },
        { authInstance: { currentUser: user }, fetcher }
      )
    ).resolves.toEqual([{ id: "one" }]);
    expect(fetcher.mock.calls[0][0]).toContain("action=published");
    expect(fetcher.mock.calls[0][0]).toContain("className=Class+V");
    expect(fetcher.mock.calls[0][0]).toContain("subject=Math+%26+Science");
  });

  it("preserves safe server error codes for the UI", async () => {
    const fetcher = jest.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({
        ok: false,
        code: "ASSIGNMENT_DENIED",
        error: "The selected subject is not assigned.",
      }),
    });

    await expect(
      generateAudioLessonScript(
        { className: "Class V" },
        "Source",
        { authInstance: { currentUser: user }, fetcher }
      )
    ).rejects.toMatchObject({
      name: "AudioLessonServiceError",
      code: "ASSIGNMENT_DENIED",
      status: 403,
      message: "The selected subject is not assigned.",
    });
    expect(AudioLessonServiceError).toBeDefined();
  });
});
