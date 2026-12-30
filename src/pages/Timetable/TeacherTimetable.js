// --------------------New code 2---------------------
import React, { useEffect, useState } from "react";
import { onValue, ref } from "firebase/database";
import { db } from "../firebase";
import "./TimetableTables.css";

const TeacherTimetable = () => {
  const [formData, setFormData] = useState({ teacher: "" });
  const [teachers, setTeachers] = useState([]);
  const [timetableData, setTimetableData] = useState([]);
  const [numberOfPeriods, setNumberOfPeriods] = useState(0);
  const [availablePeriods, setAvailablePeriods] = useState([]);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfDownloadError, setPdfDownloadError] = useState("");
  const [pdfDownloadSuccess, setPdfDownloadSuccess] = useState("");
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const udiseNumber = localStorage.getItem("udiseNumber");
const [schoolData, setSchoolData] = useState('');

  // Fetch the number of periods from Firebase
  useEffect(() => {
    const periodsRef = ref(db, `schoolRegister/${udiseNumber}/periods/`);
    onValue(periodsRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.val();
        setNumberOfPeriods(data.numberOfPeriods || 0);

        const periodsArray = Array.from(
          { length: data.numberOfPeriods || 0 },
          (_, i) => `${i + 1}`
        );
        setAvailablePeriods(periodsArray);
      }
      else{
        const periodsArray = Array.from(
          { length: 7 || 0 },
          (_, i) => `${i + 1}`
        );
        setAvailablePeriods(periodsArray);
      }
    });
  }, []);

  const openIndexedDB = () => {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('SchoolManagementDB'); // Use your actual DB name and version

      request.onerror = (event) => {
        console.error("IndexedDB error:", event.target.error);
        reject("Error opening IndexedDB");
      };

      request.onsuccess = (event) => {
        resolve(event.target.result);
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('studentData')) {
          db.createObjectStore('studentData', { keyPath: 'id' });
        }
      };
    });
  };

    const fetchSchoolData = async () => {
      if (udiseNumber) {
        try {
          const db = await openIndexedDB();
          const transaction = db.transaction(['schoolData'], 'readonly');
          const objectStore = transaction.objectStore('schoolData');
          const request = objectStore.get(udiseNumber);
  
          request.onsuccess = (event) => {
            const data = event.target.result;
            if (data) {
              setSchoolData(data);
            }
          };
  
          request.onerror = (event) => {
            console.error("Error fetching school data:", event.target.error);
          };
        } catch (error) {
          console.error('Error fetching school data:', error);
        }
      }
    };
        useEffect(() => {
          fetchSchoolData ();
      }, [udiseNumber]);
    
  // Fetch all unique teachers
  useEffect(() => {
    const fetchTeacherData = () => {
      const teacherRef = ref(db, `AttendanceData/${udiseNumber}/AttData`);

      onValue(
        teacherRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const teachersData = snapshot.val();
            const teacherList = [];

            Object.keys(teachersData).forEach((mobileNumber) => {
              const teacher = teachersData[mobileNumber];
              if (teacher?.Name) {
                teacherList.push(teacher.Name);
              }
            });

            setTeachers(teacherList);
            console.log("Fetched teachers:", teacherList); // Debugging
          } else {
            console.log("No teacher data found");
          }
        },
        (error) => {
          console.error("Firebase error:", error);
        }
      );
    };

    if (udiseNumber) fetchTeacherData();
  }, [udiseNumber]);


  // Fetch timetable data
  useEffect(() => {
    if (formData.teacher) {
      const timetableRef = ref(db, `schoolRegister/${udiseNumber}/periodAssign`);
      onValue(timetableRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          const formattedData = [];
          Object.keys(data).forEach((cls) => {
            Object.keys(data[cls]).forEach((div) => {
              if (data[cls][div][formData.teacher]) {
                Object.keys(data[cls][div][formData.teacher]).forEach((day) => {
                  const periods = data[cls][div][formData.teacher][day];
                  Object.keys(periods).forEach((periodName) => {
                    formattedData.push({
                      day,
                      period: periodName,
                      periodName,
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
      });
    } else {
      setTimetableData([]);
    }
  }, [formData.teacher]);

  const handleTeacherChange = (e) => {
    setFormData((prev) => ({ ...prev, teacher: e.target.value }));
  };

  // Group timetable by day for rendering
  const groupedTimetable = days.reduce((acc, day) => {
    acc[day] = timetableData.filter((item) => item.day === day);
    return acc;
  }, {});

  const handleDownloadPdf = async () => {
    setPdfDownloadError("");
    setPdfDownloadSuccess("");
    setIsDownloadingPdf(true);

    try {
      const jspdfModule = await import("jspdf");
      const jsPDF = jspdfModule.jsPDF || jspdfModule.default;
      const autoTableModule = await import("jspdf-autotable");
      const autoTable = autoTableModule.default || autoTableModule;
      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

      const pageCenter = pdf.internal.pageSize.getWidth() / 2;
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(15);
      pdf.text(schoolData.schoolName || "Teacher Timetable", pageCenter, 13, {
        align: "center",
      });

      if (schoolData.taluka || schoolData.jilha) {
        pdf.setFont("helvetica", "normal");
        pdf.setFontSize(9);
        pdf.text(
          `Tal.: ${schoolData.taluka || "-"}  |  Dist.: ${schoolData.jilha || "-"}`,
          pageCenter,
          19,
          { align: "center" }
        );
      }

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.text(
        formData.teacher
          ? `Teacher Timetable - ${formData.teacher}`
          : "Teacher Timetable",
        pageCenter,
        27,
        { align: "center" }
      );

      const columns = ["Day", ...availablePeriods.map((period) => `Period ${period}`)];
      const rows = days.map((day) => [
        day,
        ...availablePeriods.map((period) => {
          const entry = groupedTimetable[day]?.find(
            (item) => item.period === `${period}`
          );
          if (!entry) return "-";

          return [
            `Subject: ${entry.subject || "-"}`,
            `Class: ${entry.class || "-"}`,
            `Division: ${entry.division || "-"}`,
            `Time: ${entry.startTime || "-"} - ${entry.endTime || "-"}`,
          ].join("\n");
        }),
      ]);

      const tableOptions = {
        head: [columns],
        body: rows,
        startY: 33,
        margin: { left: 8, right: 8, bottom: 10 },
        styles: {
          font: "helvetica",
          fontSize: 7.5,
          cellPadding: 2.2,
          overflow: "linebreak",
          valign: "middle",
          lineColor: [215, 226, 238],
          lineWidth: 0.2,
          textColor: [51, 65, 85],
        },
        headStyles: {
          fillColor: [11, 91, 148],
          textColor: [255, 255, 255],
          fontStyle: "bold",
        },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        columnStyles: {
          0: { cellWidth: 22, fontStyle: "bold" },
        },
      };

      if (typeof autoTable === "function") {
        autoTable(pdf, tableOptions);
      } else if (typeof pdf.autoTable === "function") {
        pdf.autoTable(tableOptions);
      } else {
        throw new Error("The PDF table generator is unavailable.");
      }

      const safeTeacherName = (formData.teacher || "weekly")
        .trim()
        .replace(/[^a-zA-Z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "") || "weekly";
      pdf.save(`teacher-timetable-${safeTeacherName}.pdf`);
      setPdfDownloadSuccess("Timetable PDF downloaded.");
    } catch (error) {
      console.error("Teacher timetable PDF download failed:", error);
      setPdfDownloadError("Could not download the PDF. Please try again.");
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  return (
    <div className="main-content-of-page timetable-teacher-page">
      <div className="timetable-teacher-header">
        <h1 className="timetable-teacher-heading">Teacher Timetable</h1>
        <div className="card no-print timetable-teacher-filter">
          <div className="card-body no-print">
            <label htmlFor="teacherSelect" className="form-label no-print">
              Select Teacher
            </label>
            <select
              className="form-select no-print"
              id="teacherSelect"
              value={formData.teacher}
              onChange={handleTeacherChange}
            >
              <option value="">Select Teacher</option>
              {teachers.map((teacher) => (
                <option key={teacher} value={teacher}>
                  {teacher}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="timetable-teacher-results">
        <div className="timetable-teacher-school">
          {schoolData.schoolName && (
            <h2 className="timetable-teacher-school-name">
              {schoolData.schoolName}
            </h2>
          )}
          <p className="timetable-teacher-school-location">
            Tal.:- {schoolData.taluka || "-"}, Dist.:- {schoolData.jilha || "-"}
          </p>
          {formData.teacher && (
            <p className="timetable-teacher-selected-name">
              {formData.teacher}
            </p>
          )}
        </div>

        <div className="timetable-table-scroll timetable-teacher-table-scroll">
        <table
          className="table timetable-aligned-table timetable-period-grid"
          style={{
            minWidth: `${110 + availablePeriods.length * 135}px`,
          }}
        >
          <thead className="table-primary">
            <tr>
              <th>Day</th>
              {availablePeriods.map((period) => (
                <th key={`period-${period}`}>
                  Period {period}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day}>
                <td className="timetable-period-day">{day}</td>
                {availablePeriods.map((period) => {
                  const entry = groupedTimetable[day]?.find(
                    (item) => item.period === `${period}`
                  );
                  return (
                    <td key={`day-${day}-period-${period}`}>
                      {entry ? (
                        <div className="timetable-period-entry">
                          <p><span>Subject</span><strong>{entry.subject}</strong></p>
                          <p><span>Class</span><strong>{entry.class}</strong></p>
                          <p><span>Division</span><strong>{entry.division}</strong></p>
                          <p><span>Time</span><strong>{entry.startTime} - {entry.endTime}</strong></p>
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

        <div className="timetable-form-actions">
          {pdfDownloadSuccess && (
            <p className="timetable-pdf-success" role="status">
              {pdfDownloadSuccess}
            </p>
          )}
          {pdfDownloadError && (
            <p className="timetable-pdf-error" role="alert">
              {pdfDownloadError}
            </p>
          )}
          <button
            type="button"
            className="no-print btn btn-primary timetable-primary-action"
            onClick={handleDownloadPdf}
            disabled={isDownloadingPdf}
          >
            {isDownloadingPdf ? "Generating PDF..." : "Download PDF"}
          </button>
        </div>
      </div>

      <style>
        {`
        @media print {
          body {
            -webkit-print-color-adjust: exact;
          }
          
          .no-print {
            display: none !important;
          }

          table {
            width: 100%;
            table-layout: auto;
            border-collapse: collapse;
          }

          th, td {
            border: 1px solid #000;
            padding: 8px;
            text-align: center;
            font-size: 12px;
          }

          thead {
            background-color: #007bff;
            color: white;
          }

          tr {
            page-break-inside: avoid;
          }

          h2 {
            text-align: center;
            margin-bottom: 20px;
          }
        }
        `}
      </style>
    </div>

  );
};

export default TeacherTimetable;