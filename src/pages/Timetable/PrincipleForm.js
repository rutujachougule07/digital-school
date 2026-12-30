import React, { useEffect, useState } from "react";
import { db } from "../firebase";
import { ref, onValue } from "firebase/database";
import "./TimetableTables.css";

const PrincipleForm = () => {
  const [selectedType, setSelectedType] = useState(""); // "class" or "teacher"
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [timetableData, setTimetableData] = useState([]);
  const [classOptions, setClassOptions] = useState([]);
  const [divisionOptions, setDivisionOptions] = useState([]);
  const [teacherOptions, setTeacherOptions] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [numberOfPeriods, setNumberOfPeriods] = useState(0);
  const [isLoading, setIsLoading] = useState(false); // Loading state
  const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const [currentTimetable, setCurrentTimetable] = useState({});
  const [isFieldsVisible, setIsFieldsVisible] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfDownloadError, setPdfDownloadError] = useState("");
  const [pdfDownloadSuccess, setPdfDownloadSuccess] = useState("");
  const udiseNumber = localStorage.getItem("udiseNumber");
  const [boardType, setBoardType] = useState(localStorage.getItem("boardType") || ""); // Add boardType state
  const [allTimetables, setAllTimetables] = useState({});
const [isAllClassTimetable, setIsAllClassTimetable] = useState(false); // New state variable

  // Fetch class options
  useEffect(() => {
    setIsLoading(true);
    const timeRef = ref(db, `schoolRegister/${udiseNumber}/periodAssign/`);
    onValue(timeRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const classNames = Object.keys(data);
        setClassOptions(classNames);
      } else {
        setClassOptions([]);
      }
      setIsLoading(false);
    });
  }, []);


  useEffect(() => {
    if (selectedClass) {
      setIsLoading(true);
      const timeRef = ref(db, `schoolRegister/${udiseNumber}/periodAssign/${selectedClass}`);
      onValue(timeRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          setDivisionOptions(Object.keys(data));
        } else {
          setDivisionOptions([]);
        }
        setIsLoading(false);
      });
    }
  }, [selectedClass]);

  useEffect(() => {
    setIsLoading(true);
    const periodsRef = ref(db, `schoolRegister/${udiseNumber}/periods/`);
    onValue(periodsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setNumberOfPeriods(data.numberOfPeriods || 0);
        const periodsArray = Array.from({ length: data.numberOfPeriods || 0 }, (_, i) => `${i + 1}`);
        setPeriods(periodsArray);
      }
      else{
        setNumberOfPeriods(7 || 0);
        const periodsArray = Array.from({ length: 7 || 0 }, (_, i) => `${i + 1}`);
        setPeriods(periodsArray);
      }
      setIsLoading(false);
    });
  }, []);

  // Fetch all unique teachers
  useEffect(() => {
    setIsLoading(true);
    const teacherRef = ref(db, `AttendanceData/${udiseNumber}/AttData`);
    onValue(teacherRef, (snapshot) => {
      if (snapshot.exists()) {
        const teachersData = snapshot.val();
        const teacherList = [];
        Object.keys(teachersData).forEach((mobileNumber) => {
          const teacher = teachersData[mobileNumber];
          if (teacher?.Name) {
            teacherList.push(teacher.Name);
          }
        });
        setTeacherOptions(teacherList);
      } else {
        setTeacherOptions([]);
      }
      setIsLoading(false);
    });
  }, [udiseNumber]);

  // Fetch timetable data for selected class and division
  useEffect(() => {
    
 if (selectedClass === "All") {
    setIsLoading(true);
    const timeRef = ref(db, `schoolRegister/${udiseNumber}/periodAssign`);
    onValue(timeRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        const allTimetableData = {};
        Object.keys(data).forEach((cls) => {
          Object.keys(data[cls]).forEach((div) => {
            const teacherData = data[cls][div];
            const timetable = {};
            weekdays.forEach((day) => {
              timetable[day] = {};
              periods.forEach((p) => {
                timetable[day][p] = { subject: "-", teacher: "-", time: "-" };
              });
            });
            Object.keys(teacherData).forEach((teacherName) => { 
              Object.keys(teacherData[teacherName]).forEach((day) => {
                Object.keys(teacherData[teacherName][day]).forEach((periodNo) => {
                  const periodEntry = teacherData[teacherName][day][periodNo];
                  timetable[day][periodNo] = {
                    subject: periodEntry.subject || "-",
                    teacher: periodEntry.teacher || "-",
                    time: periodEntry.startTime && periodEntry.endTime
                      ? `${periodEntry.startTime} - ${periodEntry.endTime}`
                      : "-"
                  };
                });
              });
            });
            allTimetableData[`${cls}-${div}`] = timetable;
          });
        });
        setAllTimetables(allTimetableData);
     }
      setIsLoading(false);
    })
     } else if (selectedClass && selectedDivision && (boardType !== "icse" ||  boardType !== "cbse" ) ) {
      setIsLoading(true);
      const timeRef = ref(db, `schoolRegister/${udiseNumber}/periodAssign/${selectedClass}/${selectedDivision}`);
      onValue(timeRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const formattedTimetable = {};
          let maxPeriodsLocal = 0;
          const formattedData = [];

          // Format data to include empty slots for unfilled periods
          weekdays.forEach((weekday) => {
            formattedTimetable[weekday] = {};

            // Fill all periods with default empty data
            periods.forEach((period) => {
              formattedTimetable[weekday][period] = {
                subject: "-",
                teacher: "-",
                time: "-",
              };
            });
          });

          // Populate timetable with actual data from Firebase
          Object.keys(data).forEach((teacher) => {
            const teacherData = data[teacher];
            Object.keys(teacherData).forEach((weekday) => {
              const weekdayData = teacherData[weekday];
              Object.keys(weekdayData).forEach((period) => {
                const periodNumber = parseInt(period, 10);
                const { subject, teacher, startTime, endTime } = weekdayData[period];

                formattedTimetable[weekday][periodNumber] = {
                  subject: subject || "-",
                  teacher: teacher || "-",
                  time: startTime && endTime ? `${startTime} - ${endTime}` : "-",
                };
              });
            });
          });

          setCurrentTimetable(formattedTimetable);
          setIsFieldsVisible(true);
        } else {
          setCurrentTimetable({});
          setIsFieldsVisible(false);
        }
        setIsLoading(false);
      });
    } else {
      setCurrentTimetable({});
      setIsFieldsVisible(false);
    }
  }, [selectedClass, selectedDivision, boardType, periods]);

  useEffect(() => {
    if (selectedTeacher && (boardType !== "icse" || boardType !== "cbse")) {
      setIsLoading(true);
      const timetableRef = ref(db, `schoolRegister/${udiseNumber}/periodAssign`);
      onValue(timetableRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const formattedData = [];

          Object.keys(data).forEach((cls) => {
            Object.keys(data[cls]).forEach((div) => {
              if (data[cls][div][selectedTeacher]) {
                Object.keys(data[cls][div][selectedTeacher]).forEach((day) => {
                  const periods = data[cls][div][selectedTeacher][day];
                  Object.keys(periods).forEach((periodName) => {
                    formattedData.push({
                      day,
                      period: periodName,
                      subject: periods[periodName].subject,
                      startTime: periods[periodName].startTime,
                      endTime: periods[periodName].endTime,
                      class: cls,
                      division: div,
                    });
                  });
                });
              }
            });
          });

          setTimetableData(formattedData);
        } else {
          setTimetableData([]);
        }
        setIsLoading(false);
      });
    } else {
      setTimetableData([]);
    }
  }, [selectedTeacher, boardType]);

  const handleTeacherChange = (e) => {
    setSelectedTeacher(e.target.value);
  };

  const handleClassChange = (e) => {
    setSelectedClass(e.target.value);
     setIsAllClassTimetable(e.target.value === "All");
  };

  const handleDivisionChange = (e) => {
    setSelectedDivision(e.target.value);
  };

  const handleDownloadPdf = async () => {
    setPdfDownloadError("");
    setPdfDownloadSuccess("");
    setIsDownloadingPdf(true);

    const pdfContent = document.getElementById("print-content");
    let originalWidth = "";

    try {
      if (!pdfContent) {
        throw new Error("Timetable content is unavailable.");
      }

      originalWidth = pdfContent.style.width;
      const tableWidths = Array.from(
        pdfContent.querySelectorAll("table"),
        (table) => table.scrollWidth
      );
      const exportWidth = Math.max(pdfContent.clientWidth, ...tableWidths);
      pdfContent.classList.add("timetable-pdf-export");
      pdfContent.style.width = `${exportWidth}px`;

      const module = await import("html2pdf.js");
      const html2pdf = module.default || module;
      if (typeof html2pdf !== "function") {
        throw new Error("The PDF generator is unavailable.");
      }

      const selection =
        selectedType === "class"
          ? selectedClass === "All"
            ? "all-classes"
            : `${selectedClass || "class"}-${selectedDivision || "all-divisions"}`
          : selectedType === "teacher"
            ? selectedTeacher || "teacher"
            : selectedType || "all";
      const filenameSuffix =
        String(selection)
          .trim()
          .replace(/[^a-zA-Z0-9_-]+/g, "-")
          .replace(/^-+|-+$/g, "") || "all";

      await html2pdf()
        .set({
          margin: 8,
          filename: `all-timetable-${filenameSuffix}.pdf`,
          image: { type: "jpeg", quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            logging: false,
            backgroundColor: "#ffffff",
            windowWidth: exportWidth,
          },
          jsPDF: {
            unit: "mm",
            format:
              selectedType === "class" && selectedClass === "All"
                ? "a3"
                : "legal",
            orientation: "landscape",
          },
          pagebreak: { mode: ["css", "legacy"] },
        })
        .from(pdfContent)
        .save();

      setPdfDownloadSuccess("Timetable PDF downloaded.");
    } catch (error) {
      console.error("All timetable PDF download failed:", error);
      setPdfDownloadError("Could not download the PDF. Please try again.");
    } finally {
      if (pdfContent) {
        pdfContent.style.width = originalWidth;
        pdfContent.classList.remove("timetable-pdf-export");
      }
      setIsDownloadingPdf(false);
    }
  };

  // Render timetable for class/division
  const renderClassTimetable = () => {
    return weekdays.map((weekday) => (
      <tr key={weekday}>
        <td className="timetable-all-day-name">{weekday}</td>
        {periods.map((period, colIndex) => {
          const periodData = currentTimetable[weekday]?.[period];
          return (
            <td className="timetable-all-period-cell" key={colIndex}>
              {periodData && periodData.subject !== "-" ? (
                <div className="timetable-all-period-details">
                  <strong>{periodData.subject}</strong>
                  <span>{periodData.teacher}</span>
                  <span className="timetable-all-period-time">{periodData.time}</span>
                </div>
              ) : (
                "-"
              )}
            </td>
          );
        })}
      </tr>
    ));
  };

  const renderTeacherTimetable = () => {
    return weekdays.map((weekday) => (
      <tr key={weekday}>
        <td className="timetable-all-day-name">{weekday}</td>
        {periods.map((period, colIndex) => {
          const periodData = timetableData.find((item) => item.day === weekday && item.period === period);
          return (
            <td className="timetable-all-period-cell" key={colIndex}>
              {periodData ? (
                <div className="timetable-all-period-details">
                  <strong>{periodData.subject}</strong>
                  <span>{periodData.class} {boardType !== "ICSE" ? periodData.division : "DVCO"}</span>
                  <span className="timetable-all-period-time">
                    {periodData.startTime} - {periodData.endTime}
                  </span>
                </div>
              ) : (
                "-"
              )}
            </td>
          );
        })}
      </tr>
    ));
  };
  useEffect(() => {
    if (selectedType === "daywise" && boardType !== "ICSE") {
      setIsLoading(true);
      const timeRef = ref(db, `schoolRegister/${udiseNumber}/periodAssign`);
      onValue(timeRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const allData = {};
  
          Object.keys(data).forEach((className) => {
            Object.keys(data[className]).forEach((divisionName) => {
              const fullName = divisionName!=='-' ? `${className}-${divisionName}` : `${className}`;
              
              const teacherData = data[className][divisionName];
              
              // Initialize the timetable structure
              const timetable = {};
              weekdays.forEach((day) => {
                timetable[day] = {};
                periods.forEach((p) => {
                  timetable[day][p] = { subject: "-", teacher: "-", time: "-" };
                });
              });
  
              Object.keys(teacherData).forEach((teacherName) => {
                Object.keys(teacherData[teacherName]).forEach((day) => {
                  Object.keys(teacherData[teacherName][day]).forEach((periodNo) => {
                    const periodEntry = teacherData[teacherName][day][periodNo];
                    timetable[day][periodNo] = {
                      subject: periodEntry.subject || "-",
                      teacher: periodEntry.teacher || "-",
                      time: periodEntry.startTime && periodEntry.endTime
                        ? `${periodEntry.startTime} - ${periodEntry.endTime}`
                        : "-"
                    };
                  });
                });
              });
  
              allData[fullName] = timetable;
            });
          });
  
          setAllTimetables(allData);
        } else {
          setAllTimetables({});
        }
        setIsLoading(false);
      });
    }
  }, [selectedType, boardType, periods]);
  
  const renderDaywiseTables = () => {
    return weekdays.map((day) => {
      // Check if at least one subject exists on this day
      const hasData = Object.values(allTimetables).some((classTimetable) => {
        return Object.values(classTimetable[day] || {}).some((periodData) => periodData?.subject && periodData.subject !== "-");
      });
  
      if (!hasData) return null; // Skip rendering if no data for this day
  
      return (
        <section key={day} className="timetable-daywise-section">
          <h3 className="timetable-daywise-heading">{day}</h3>
          <div className="timetable-table-scroll">
          <table className="timetable-aligned-table timetable-period-grid timetable-all-result-table timetable-daywise-grid">
            <thead>
              <tr>
                <th>Class</th>
                {periods.map((p) => (
                  <th key={p}>Period {p}</th>
                ))}
              </tr>
            </thead>
            <tbody>
  {Object.keys(allTimetables).map((classDiv) => {
    const classDayData = allTimetables[classDiv]?.[day];

    // Check if any period has a real subject (i.e., not "-")
    const hasAnyPeriodAssigned = Object.values(classDayData || {}).some(
      (entry) => entry?.subject && entry.subject !== "-"
    );

    if (!hasAnyPeriodAssigned) return null; // Skip this row entirely

    return (
      <tr key={classDiv}>
        <td className="timetable-all-class-name">{classDiv}</td>
        {periods.map((p) => {
          const entry = classDayData?.[p];
          return (
            <td key={p} className="timetable-all-period-cell">
              {entry?.subject && entry.subject !== "-" ? (
                <div className="timetable-all-period-details">
                  <strong>{entry.subject}</strong>
                  <span>{entry.teacher}</span>
                  <span className="timetable-all-period-time">{entry.time}</span>
                </div>
              ) : ""}
            </td>
          );
        })}
      </tr>
    );
  })}
</tbody>

          </table>
          </div>
        </section>
      );
    });
  };
  
  const renderAllTimetables = () => {
    return (
      <div className="timetable-all-classes-grid-container">
        {Object.keys(allTimetables).map((classDiv) => {
          const classDayData = allTimetables[classDiv];

          return (
            <section key={classDiv} className="timetable-all-class-card">
              <h3 className="timetable-all-class-heading">
                {classDiv}
              </h3>
              <div className="timetable-table-scroll">
              <table className="timetable-aligned-table timetable-period-grid timetable-all-classes-grid">
                <thead>
                  <tr>
                    <th>Day</th>
                    {periods.map((p) => (
                      <th key={p}>
                        P{p}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {weekdays.map((day) => (
                    <tr key={day}>
                      <td className="timetable-all-short-day">
                        {day.slice(0,3)}
                      </td>
                      {periods.map((period) => {
                        const periodData = classDayData[day]?.[period];
                        return (
                          <td className="timetable-all-period-cell" key={period}>
                            {periodData && periodData.subject !== "-" ? (
                              <div className="timetable-all-period-details">
                                <strong>{periodData.subject}</strong>
                                <span>{periodData.teacher}</span>
                                <span className="timetable-all-period-time">
                                  {periodData.time}
                                </span>
                              </div>
                            ) : (
                              "-"
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </section>
          );
        })}
      </div>
    );
  };



  return (
    <div className="main-content-of-page timetable-all-page">
      <div className="timetable-all-container">
        <h2 className="timetable-all-heading">All Timetable</h2>
        <form className={`timetable-all-form no-print timetable-all-form-${selectedType || "empty"}`}>
          <div className="timetable-all-form-grid">
            <div className="timetable-all-field">
              <label htmlFor="timetable-type" className="no-print">
                Select Type:
              </label>
              <select
                id="timetable-type"
                className="no-print"
                onChange={(e) => setSelectedType(e.target.value)}
                value={selectedType}
              >
                <option value="">--Select--</option>
                <option value="class">Class</option>
                <option value="teacher">Teacher</option>
                <option value="daywise">Day Wise</option>
              </select>
            </div>

            {selectedType === "class" && (
              <>
                <div className="timetable-all-field">
                  <label htmlFor="timetable-class" className="no-print">
                    Select Class:
                  </label>
                  <select
                    id="timetable-class"
                    className="no-print"
                    onChange={handleClassChange}
                    value={selectedClass}
                  >
                    <option value="">--Select Class--</option>
                    <option value="All">All</option>
                    {classOptions.map((className) => (
                      <option key={className} value={className}>
                        {className}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="timetable-all-field">
                  <label htmlFor="timetable-division" className="no-print">
                    Select Division:
                  </label>
                  <select
                    id="timetable-division"
                    className="no-print"
                    onChange={handleDivisionChange}
                    value={selectedDivision}
                  >
                    <option value="">--Select Division--</option>
                    {divisionOptions.map((division) => (
                      <option key={division} value={division}>
                        {division}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {selectedType === "teacher" && (
              <div className="timetable-all-field">
                <label htmlFor="timetable-teacher" className="no-print">
                  Select Teacher:
                </label>
                <select
                  id="timetable-teacher"
                  className="no-print"
                  onChange={handleTeacherChange}
                  value={selectedTeacher}
                >
                  <option value="">--Select Teacher--</option>
                  {teacherOptions.map((teacher) => (
                    <option key={teacher} value={teacher}>
                      {teacher}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </form>

        <div className="timetable-form-actions timetable-all-actions no-print">
          {pdfDownloadError && (
            <p className="timetable-pdf-error" role="alert">
              {pdfDownloadError}
            </p>
          )}
          {pdfDownloadSuccess && (
            <p className="timetable-pdf-success" role="status">
              {pdfDownloadSuccess}
            </p>
          )}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
            className="no-print btn btn-primary timetable-primary-action"
          >
            {isDownloadingPdf ? "Generating PDF..." : "Download PDF"}
          </button>
        </div>

        <div id="print-content" className="timetable-all-output">
        {selectedType === "daywise" && (boardType !== "icse" || boardType !== "cbse")? (
  renderDaywiseTables()
) : (selectedType === "class" && selectedClass && selectedDivision && (boardType !== "icse" || boardType !== "cbse") ) ||
   (selectedType === "teacher" && selectedTeacher && (boardType !== "icse" || boardType !== "cbse")) ? (

            <>
            <h5 className="timetable-all-selection-heading">{selectedType === "class"  && (
              <>
              <span>Class:- {selectedClass} {" "} {selectedDivision}</span>
              </>
            )}
            
            {selectedType === "teacher"  && (
              <>
              <span>Teacher:- {selectedTeacher} </span>
              </>
            )}
            </h5>
            <div className="timetable-table-scroll timetable-all-table-scroll">
            <table className="timetable-aligned-table timetable-period-grid timetable-all-result-table">
              <thead>
                <tr>
                  <th>Day</th>
                  {periods.map((period) => (
                    <th key={period}>
                      Period {period}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedType === "teacher" ? renderTeacherTimetable() : renderClassTimetable()}
              </tbody>
            </table>
            </div>
             </>
            ) : (selectedType === "class" && selectedClass === "All") ? (
              renderAllTimetables() // Render all timetables when "All" is selected
            ) : isLoading ? (
              <p className="timetable-all-state" role="status">Loading timetable...</p>
            ) : (
              <p className="timetable-all-state timetable-all-empty" role="status">
                No data available
              </p>
            )}
          </div>

         <style>{`
        th, td {
          width: auto;
        }
        ${isAllClassTimetable ? `
          @media print {
            @page {
              size: A3 landscape;
              margin: 0;
            }
            body {
              margin: 0;
              padding: 0;
            }
            .main-content-of-page {
              display: flex;
              flex-direction: column;
              align-items: center;
            }
            #print-content {
              display: flex;
              flex-wrap: wrap;
              justify-content: space-around;
            }
            table {
              page-break-inside: avoid;
              margin: 10px;
              border-collapse: collapse;
              width: auto; /* Adjust width for printing */
            }
            th, td {
              border: 1px solid gray;
              padding: 5px;
              text-align: center;
            }
          }
        ` : ''}
      `}</style>
      
      </div>
    </div>
  );
};
export default PrincipleForm;