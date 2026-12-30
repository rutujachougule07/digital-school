import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useNavigate } from 'react-router-dom';
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { getDatabase, ref as dbRef, update } from "firebase/database";
import "./DailyReport.css";

const MobileReportDropdown = ({ label, value, options, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef(null);

  return (
    <div
      className="daily-report-mobile-dropdown"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsOpen(false);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          setIsOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="daily-report-mobile-trigger"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span>{options.find((option) => option.value === value)?.label || label}</span>
        <span className="daily-report-mobile-chevron" aria-hidden="true">⌄</span>
      </button>
      {isOpen && (
        <div className="daily-report-mobile-options" role="listbox" aria-label={label}>
          {options.map((option) => (
            <button
              key={option.value || "empty"}
              type="button"
              role="option"
              aria-selected={value === option.value}
              className={`daily-report-mobile-option${value === option.value ? " is-selected" : ""}`}
              onClick={() => {
                onChange(option.value);
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

function DailyReport() {
  const [employeeDetails, setEmployeeDetails] = useState({});
  const [selectedGender, setSelectedGender] = useState('Total Staff');

const [attendanceData, setAttendanceData] = useState([]);
const udiseNumber = localStorage.getItem("udiseNumber");
const [language, setLanguage] = useState(localStorage.getItem('language') || 'English');

  const navigate = useNavigate();

     useEffect(() => {
        const storedLanguage = localStorage.getItem('language') || 'English';
        setLanguage(storedLanguage);
      }, []);


  // Fetch attendance data based on selected UDISE number
 useEffect(() => {
  const fetchAttendanceData = async () => {
    if (udiseNumber) {
      const url = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/AttendanceData/${udiseNumber}/AttData.json`;
      try {
        const response = await fetch(url);
        const data = await response.json();
        if (data) {
          const attendanceArray = Object.keys(data).map(key => ({
            mobile: key,
            name: data[key].Name,
          }));
          setAttendanceData(attendanceArray);
        }
      } catch (error) {
        console.error('Error fetching attendance data:', error);
      }
    }
  };
  fetchAttendanceData();
}, [udiseNumber]);

  useEffect(() => {
    const fetchData = async () => {
      const url = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/AttendanceData.json`;

      try {
        const response = await fetch(url);
        const data = await response.json();

        if (data) {

          setEmployeeDetails(data);
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      }
    };

    fetchData();
  }, [udiseNumber]);

  useEffect(() => {
    const fetchAttendanceData = async () => {
  
      const url = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/AttendanceData/${udiseNumber}/AttData.json`;
  
      try {
        const response = await fetch(url);
        const data = await response.json();
  
        if (data) {
          const attendanceArray = Object.keys(data).map(key => ({
            mobile: key,
            name: data[key].Name,
          }));
          
          // Log the fetched data to the console
          console.log('Fetched Attendance Data:', attendanceArray);
  
          setAttendanceData(attendanceArray);
        }
      } catch (error) {
        console.error('Error fetching attendance data:', error);
      }
    };
  
    fetchAttendanceData();
  }, [udiseNumber]); // No dependencies, runs once on mount


 

  const handleGenderChange = (event) => {
    const gender = event.target.value;
    setSelectedGender(gender);
    
    if (udiseNumber && gender === 'Male Staff') {
    
      const fetchMaleStaff = async () => {
        const url = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/AttendanceData/${udiseNumber}/AttData.json`;
        
        try {
          const response = await fetch(url);
          const data = await response.json();
        
          if (data) {
            const maleStaff = Object.keys(data).filter(mobile => data[mobile]?.Personaldetails?.Gender === 'Male');
            console.log("maleStaff", maleStaff);
        
            const maleStaffData = maleStaff.map(mobile => ({
              mobile,
              name: data[mobile].Name,
            }));
            setAttendanceData(maleStaffData);
          }
        } catch (error) {
          console.error('Error fetching male staff:', error);
        }
      };
    
      fetchMaleStaff();
    } else if (udiseNumber && gender === 'Female Staff') {
    
      const fetchFemaleStaff = async () => {
        const url = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/AttendanceData/${udiseNumber}/AttData.json`;
        
        try {
          const response = await fetch(url);
          const data = await response.json();
        
          if (data) {
            const femaleStaff = Object.keys(data).filter(mobile => data[mobile]?.Personaldetails?.Gender === 'Female');
            const femaleStaffData = femaleStaff.map(mobile => ({
              mobile,
              name: data[mobile].Name,
            }));
            setAttendanceData(femaleStaffData);
          }
        } catch (error) {
          console.error('Error fetching female staff:', error);
        }
      };
    
      fetchFemaleStaff();
    } else if (udiseNumber && gender === 'Total Staff') {
      const fetchTotalStaff = async () => {
        const url = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/AttendanceData/${udiseNumber}/AttData.json`;
        
        try {
          const response = await fetch(url);
          const data = await response.json();
        
          if (data) {
            const totalStaff = Object.keys(data).map(mobile => ({
              mobile: data[mobile].Mobno,
              name: data[mobile].Name,
            }));
            setAttendanceData(totalStaff);
          }
        } catch (error) {
          console.error('Error fetching total staff:', error);
        }
      };
    
      fetchTotalStaff();
    } else {
         
    }
  };

  const handleTotalStaffReport = () => {
    const totalStaffData = attendanceData.map(employee => ({
      mobile: employee.mobile,
      name: employee.name,
      gender: employeeDetails[udiseNumber]?.AttData[employee.mobile]?.Gender || 'Unknown',
    }));

    
console.log("totalStaffData",totalStaffData);

    navigate(`/total-staff-report?adminmob=${localStorage.getItem('adminmob')}&branchId=${udiseNumber}`, { state: { totalStaffData:attendanceData, udiseNumber } });
  };

  const handleAttendanceStaffReport = () => {
    navigate('/attendance-staff-report', {
      state: {
        adminmob: localStorage.getItem('adminmob'),
        branchId: udiseNumber,
      },
    });
  };

  const handleMaleStaffReport = () => {
    const maleStaffData = attendanceData.filter(employee =>
      employeeDetails[udiseNumber]?.AttData[employee.mobile] && employeeDetails[udiseNumber]?.AttData[employee.mobile].Personaldetails && employeeDetails[udiseNumber]?.AttData[employee.mobile].Personaldetails.Gender === 'Male'
    );
  
    navigate('/male-staff-report', { state: { maleStaffData } });
  };

  const handleFemaleStaffReport = () => {
    const femaleStaffData = attendanceData.filter(employee =>
      employeeDetails[udiseNumber]?.AttData[employee.mobile] && employeeDetails[udiseNumber]?.AttData[employee.mobile].Personaldetails && employeeDetails[udiseNumber]?.AttData[employee.mobile].Personaldetails.Gender === 'Female'
    );
  
    navigate('/female-staff-report', { state: { femaleStaffData } });
  };


  const getEmployeeDetailsForBranch = () => {
    if (!udiseNumber) return [];
  
    const employeesForBranch = employeeDetails[udiseNumber]?.EmployeeDetails || {};
  
    const filteredEmployees = Object.keys(employeesForBranch).filter(mobile => {
      if (selectedGender === 'Male Staff') {
        return employeesForBranch[mobile].Personaldetails && employeesForBranch[mobile].Personaldetails.Gender === 'Male';
      } else if (selectedGender === 'Female Staff') {
        return employeesForBranch[mobile].Personaldetails && employeesForBranch[mobile].Personaldetails.Gender === 'Female';
      } else {
        return true;
      }
    });
  
    return filteredEmployees.map(mobile => ({
      mobile,
      name: employeesForBranch[mobile].Personaldetails && employeesForBranch[mobile].Personaldetails.Name || 'Unknown',
      adminmob: mobile,
    }));
  };

  const handleAddStaff = () => {
    // Implement the functionality to add staff if needed
  };

  const handleClose = () => {
    navigate(-1);
  };

  const handleReportChange = (reportType) => {
    switch (reportType) {
      case 'Total Staff Report':
        handleTotalStaffReport();
        break;
      case 'Attendance Staff Report':
        handleAttendanceStaffReport();
        break;
      case 'Male Staff Report':
        handleMaleStaffReport();
        break;
      case 'Female Staff Report':
        handleFemaleStaffReport();
        break;
      case 'Date Of Joining Report':
        navigate('/date-of-join-report', {
          state: {
            adminmob: localStorage.getItem('adminmob'),
            branchId: udiseNumber,
            employeeDetails: getEmployeeDetailsForBranch().map(employee => ({
              empmobile: employee.adminmob,
              empname: employee.name,
            })),
          },
        });
        break;
      case 'Teacher Info Report':
        navigate('/teacher-info-report', {
          state: {
            adminmob: localStorage.getItem('adminmob'),
            branchId: udiseNumber,
            employeeDetails: getEmployeeDetailsForBranch().map(employee => ({
              empmobile: employee.mobile,
              empname: employee.name,
            })),
          },
        });
        break;
      default:
        break;
    }
  };

  const staffCategoryOptions = [
    { value: 'Total Staff', label: language === "English" ? "Total Staff" : "एकूण कर्मचारी" },
    { value: 'Male Staff', label: language === "English" ? "Male Staff" : "पुरुष कर्मचारी" },
    { value: 'Female Staff', label: language === "English" ? "Female Staff" : "महिला कर्मचारी" },
  ];
  const reportOptions = [
    { value: '', label: language === "English" ? "Select Report" : "अहवाल निवडा" },
    { value: 'Total Staff Report', label: language === "English" ? "Total Staff Report" : "एकूण कर्मचारी अहवाल" },
    { value: 'Attendance Staff Report', label: language === "English" ? "Attendance Staff Report" : "उपस्थिती कर्मचारी अहवाल" },
    { value: 'Male Staff Report', label: language === "English" ? "Male Staff Report" : "पुरुष कर्मचारी अहवाल" },
    { value: 'Female Staff Report', label: language === "English" ? "Female Staff Report" : "महिला कर्मचारी अहवाल" },
    { value: 'Date Of Joining Report', label: language === "English" ? "Date Of Join Report" : "रुजु झालेली तारीख" },
    { value: 'Teacher Info Report', label: language === "English" ? "Staff Info Report" : "कर्मचारी माहिती अहवाल" },
  ];

return (
  <>
    <div className="main-content-of-page daily-report-page">
      <div className="Dailyreport-container daily-report-card">
        <div className="daily-report-header">
        <button className="daily-report-close" type="button" aria-label="Close" onClick={handleClose}>
          X
        </button>
        <h1 className="daily-report-title">{language === "English" ? "Daily Report" : "दैनिक अहवाल"}</h1>
        </div>

        <div className="daily-report-filter-panel">
            <div className="daily-report-filter-controls">
              {/* Total Staff Button */}
              <select
                className="daily-report-select"
                aria-label={language === "English" ? "Staff category" : "कर्मचारी प्रकार"}
                onChange={handleGenderChange}
                value={selectedGender}
              >
                {staffCategoryOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <MobileReportDropdown
                label={language === "English" ? "Staff category" : "कर्मचारी प्रकार"}
                value={selectedGender}
                options={staffCategoryOptions}
                onChange={(value) => handleGenderChange({ target: { value } })}
              />

              {/* Dropdown for Report Selection */}
              <select 
                className="daily-report-select daily-report-select--type"
                aria-label={language === "English" ? "Select Report" : "अहवाल निवडा"}
                onChange={(event) => handleReportChange(event.target.value)}
              >
                {reportOptions.map((option) => (
                  <option key={option.value || "empty"} value={option.value}>{option.label}</option>
                ))}
              </select>
              <MobileReportDropdown
                label={language === "English" ? "Select Report" : "अहवाल निवडा"}
                value=""
                options={reportOptions}
                onChange={handleReportChange}
              />
            </div>
        </div>

        <div className="daily-report-table-wrap">
          <table className="daily-report-table">
            <thead>
              <tr>
                <th>{language === "English" ? "Sr.No " : "अनु. क्र."}</th>
                <th>{language === "English" ? "Mobile Number" : "मोबाईल नंबर"}</th>
                <th>{language === "English" ? "Staff's Name" : "कर्मचाऱ्याचे नाव"}</th>
              </tr>
            </thead>
            <tbody>
              {attendanceData.length > 0 ? (
                attendanceData.map((employee, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    <td>
                      <Link to={`/view-attendance/${employee.mobile}?employeeName=${employee.name}`}>
                        {employee.mobile}
                      </Link>
                    </td>
                    <td>
                      <Link to={`/view-attendance/${employee.mobile}?employeeName=${employee.name}`}>
                        {employee.name}
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="daily-report-empty">
                    Please select a branch to see employee details.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
       
      </div>
    </div>
  </>
);
}

export default DailyReport;