import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import HpcMySurroundings from "./HpcMySurroundings";
import {
  getHpcMySurroundings,
  getHpcRecords,
  fetchHpcSettingsAndStudents,
} from "./hpcService";

jest.mock("./hpcService", () => {
  const actual = jest.requireActual("./hpcService");
  return {
    ...actual,
    fetchHpcSettingsAndStudents: jest.fn(),
  };
});

const mockNavigate = jest.fn();
jest.mock("react-router-dom", () => {
  const actual = jest.requireActual("react-router-dom");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => ({
      stageId: "foundational",
      classNumber: "1",
      studentKey: "student-1",
    }),
    useSearchParams: () => [
      new URLSearchParams(
        "academicYear=2026-2027&studentName=Ravi%20Kumar%20Patil"
      ),
    ],
  };
});

const adminUser = {
  status:
    "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764",
};

describe("Myself and My Surroundings", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
    localStorage.setItem("udiseNumber", "school-1");
    localStorage.setItem(
      "classDiv",
      JSON.stringify({ "Class I": { A: true } })
    );
    mockNavigate.mockClear();
    fetchHpcSettingsAndStudents.mockResolvedValue({
      defaultSettings: { defaultYear: "2026-2027" },
      students: [
        {
          id: "student-1",
          rollNo: "1",
          dob: "2018-06-15",
          stdName: "Ravi",
          stdFather: "Kumar",
          stdSurname: "Patil",
          stdPhoto: "",
          address: "Main Road",
          taluka: "Pune",
          district: "Pune",
          state: "Maharashtra",
          currentClass: "Class I",
          division: "A",
          educationalYear: "2026-2027",
        },
      ],
    });
  });

  it("loads the reference page fields and student header", async () => {
    render(<HpcMySurroundings user={adminUser} />);
    expect(await screen.findByText("मी व माझा परिसर")).toBeTruthy();
    expect(screen.getByText("Ravi Kumar Patil")).toBeTruthy();
    expect(screen.getByText("Class I")).toBeTruthy();
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByText("2026-2027")).toBeTruthy();
    expect(screen.getByText("वाचन")).toBeTruthy();
    expect(screen.getByText("सर्जनशील लेखन")).toBeTruthy();
  });

  it("saves multiple interests and page 3 fields without duplicate records", async () => {
    render(<HpcMySurroundings user={adminUser} />);
    await screen.findByText("मी व माझा परिसर");

    fireEvent.change(
      screen.getByLabelText("मोठे होऊन मला व्हायचे आहे."),
      { target: { value: "I want to become a teacher." } }
    );
    fireEvent.click(screen.getByLabelText("वाचन"));
    fireEvent.click(screen.getByLabelText("योगाभ्यास"));
    fireEvent.change(
      screen.getByLabelText("Favourite Colour / आवडता रंग"),
      { target: { value: "Blue" } }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save Draft" }));

    expect(await screen.findByRole("status")).toBeTruthy();
    await waitFor(() => {
      const records = getHpcRecords("school-1", "2026-2027");
      expect(records).toHaveLength(1);
      const form = getHpcMySurroundings(records[0]);
      expect(form.dream).toBe("I want to become a teacher.");
      expect(form.favouriteColour).toBe("Blue");
      expect(form.interests).toEqual(
        expect.arrayContaining(["reading", "yoga"])
      );
    });
  });

  it("save and continue completes the Myself and My Surroundings section", async () => {
    render(<HpcMySurroundings user={adminUser} />);
    await screen.findByText("मी व माझा परिसर");
    fireEvent.click(screen.getByRole("button", { name: "Save and Continue" }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(
        expect.stringContaining("/hpc-profile/foundational/1/student-1")
      );
    });
    const record = getHpcRecords("school-1", "2026-2027")[0];
    expect(record.sectionStatuses.myselfAndSurroundings).toBe("Completed");
  });
});
