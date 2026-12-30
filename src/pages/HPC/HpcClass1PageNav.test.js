import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import HpcClass1PageNav from "./HpcClass1PageNav";
import SectionBackButton from "../../components/SectionBackButton";

const LocationProbe = () => {
  const { pathname, search } = useLocation();
  return <div data-testid="location-probe">{`${pathname}${search}`}</div>;
};

describe("Page-to-page routing navigation", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("language", "English");
  });

  it("navigates page-to-page across Class 1 HPC sections and Preview", () => {
    render(
      <MemoryRouter
        initialEntries={[
          "/hpc-surroundings/foundational/1/student-1?academicYear=2026-2027",
        ]}
      >
        <Routes>
          <Route
            path="*"
            element={
              <>
                <HpcClass1PageNav
                  currentRoute="/hpc-surroundings"
                  stageId="foundational"
                  classNumber="1"
                  studentKey="student-1"
                  academicYear="2026-2027"
                  studentName="Payal"
                  language="English"
                />
                <LocationProbe />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Next Page: Physical and Health/i })
    );
    expect(screen.getByTestId("location-probe").textContent).toContain(
      "/hpc-physical-health/foundational/1/student-1?academicYear=2026-2027&studentName=Payal"
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Previous Page: Student Introduction/i })
    );
    expect(screen.getByTestId("location-probe").textContent).toContain(
      "/hpc-introduction/foundational/1/student-1?academicYear=2026-2027&studentName=Payal"
    );
  });

  it("hides page-to-page controls while retaining the section back link", () => {
    render(
      <MemoryRouter initialEntries={["/presentysheet"]}>
        <Routes>
          <Route
            path="*"
            element={
              <>
                <SectionBackButton />
                <LocationProbe />
              </>
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole("link", { name: /Back to Attendance/i })).toBeTruthy();
    expect(screen.queryByText("2 / 6 · Daily Sheet")).toBeNull();
    expect(screen.queryByRole("button", { name: /Next: Attendance Report/i })).toBeNull();
    expect(screen.getByTestId("location-probe").textContent).toBe("/presentysheet");
  });
});
