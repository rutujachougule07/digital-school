import {  useLocation } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
// import Sidebar from '../../components/Sidebar'
import './MdmRecordBook.css';
import { downloadMdmReportPdf } from './mdmReportPdf';
function ChavReport() {
  const location = useLocation();
  const { selectedDate } = location.state || {};
  const language = localStorage.getItem("language");
  const udiseNumber = localStorage.getItem("udiseNumber");
  const [schoolData, setSchoolData] = useState(null); 
  const [showModal, setShowModal] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth()); // Default to current month
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear()); // Default to current year
  
  
      const DB_NAME = 'SchoolManagementDB';
    const SCHOOL_STORE = 'schoolData';



const openDB = () => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME);

    request.onerror = (event) => {
      console.error("IndexedDB error:", event.target.error);
      reject(event.target.error);
    };

    request.onsuccess = (event) => {
      const db = event.target.result;
      if (!db) {
        console.error("Error: db object is not initialized");
        reject("Error: db object is not initialized");
      } else {
        resolve(db);
      }
    };

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

    
      if (!db.objectStoreNames.contains(SCHOOL_STORE)) {
        db.createObjectStore(SCHOOL_STORE, { keyPath: "udiseNumber" });
      }
    };
  });
};

  
     const fetchSchoolData = async () => {
  try {
    const db = await openDB();
    const transaction = db.transaction(SCHOOL_STORE, "readonly");
    const store = transaction.objectStore(SCHOOL_STORE);
    const udise = localStorage.getItem("udiseNumber");
    const request = store.get(udise);

    return new Promise((resolve) => {
      request.onsuccess = (event) => {
        const data = event.target.result;
        if (data) {
          console.log("School data from IndexedDB:", data);
          setSchoolData(data);
          resolve(data);
        } else {
          console.log("No school data found in IndexedDB, fetching from Firebase");
        }
      };

      request.onerror = (event) => {
        console.error("Error fetching school data from IndexedDB:", event.target.error);
      };
    });
  } catch (error) {
    console.error("Error accessing IndexedDB:", error);
  }
};
  useEffect(() => {
    fetchSchoolData(); 
  }, [selectedDate]); 

  const months = [
    { value: 0, label: language === "English" ? "January" : "जानेवारी" },
    { value: 1, label: language === "English" ? "February" : "फेब्रुवारी" },
    { value: 2, label: language === "English" ? "March" : "मार्च" },
    { value: 3, label: language === "English" ? "April" : "एप्रिल" },
    { value: 4, label: language === "English" ? "May" : "मे" },
    { value: 5, label: language === "English" ? "June" : "जून" },
    { value: 6, label: language === "English" ? "July" : "जुलै" },
    { value: 7, label: language === "English" ? "August" : "ऑगस्ट" },
    { value: 8, label: language === "English" ? "September" : "सप्टेंबर" },
    { value: 9, label: language === "English" ? "October" : "ऑक्टोबर" },
    { value: 10, label: language === "English" ? "November" : "नोव्हेंबर" },
    { value: 11, label: language === "English" ? "December" : "डिसेंबर" },
  ];

  
  const handleDownload = async () => {
    await downloadMdmReportPdf({
      element: document.querySelector(".modal-content"),
      filename: `Chav_Report_${selectedYear}_${String(selectedMonth).padStart(2, "0")}.pdf`,
      orientation: "portrait",
      language,
    });
  };
  

  return (
    <div> 
    {/* <Sidebar/> */}
      <div className='main-content-of-page mdm-register-page mdm-chav-page'>
        {showModal && (
          <div className="mdm-register-report-page" style={{
            position: 'fixed',
            top: '0',
            right: '0',
            width: '88%',
            height: '100%',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: '1000',marginTop:'25px'
          }}>
            <div className="mdm-register-report-dialog" style={{
              backgroundColor: '#fff',
              padding: '30px',
              borderRadius: '10px',
              width: '850px',
              boxShadow: '0 4px 15px rgba(0, 0, 0, 0.9)',
              maxHeight: '90%',
              overflowY: 'auto',
              position: 'relative',
            }}>
              <div className="modal-content mdm-register-report-content">
                {schoolData && (
                  <div className="mdm-chav-mobile-heading" style={{ display: 'none' }}>
                    <h2>{schoolData.schoolName}</h2>
                    {schoolData.sansthaName && <p>{schoolData.sansthaName}</p>}
                    <p>
                      {language === "English" ? "Taluka:" : "तालुका:"} {schoolData.taluka},{" "}
                      {language === "English" ? "Jilha:" : "जिल्हा:"} {schoolData.jilha}
                    </p>
                    <p className="mdm-chav-mobile-scheme">
                      {language === "English" ? "School Nutrition Scheme" : "शालेय पोषण आहार योजना"}
                    </p>
                    <p className="Dailyrgposhan">
                      {language === "English"
                        ? "Register about providing cooked food at the school level"
                        : "शिजवुन अन्न देण्याबाबत शाळास्तरावर ठेवण्याची चव नोंदवही"}
                    </p>
                    <div className="mdm-chav-mobile-month-selectors">
                      <label>
                        <span>{language === "English" ? "Month" : "महिना"}</span>
                        <select
                          value={selectedMonth}
                          onChange={(e) => setSelectedMonth(Number(e.target.value))}
                        >
                          {months.map((month) => (
                            <option key={month.value} value={month.value}>{month.label}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        <span>{language === "English" ? "Year" : "वर्ष"}</span>
                        <select
                          value={selectedYear}
                          onChange={(e) => setSelectedYear(e.target.value)}
                        >
                          <option>2023</option>
                          <option>2024</option>
                          <option>2026</option>
                          <option>2027</option>
                          <option>2028</option>
                          <option>2029</option>
                          <option>2030</option>
                          <option>2031</option>
                          <option>2032</option>
                          <option>2033</option>
                        </select>
                      </label>
                    </div>
                  </div>
                )}
                <div className="mdm-chav-table-scroll">
                <table className="mdm-register-report-table mdm-chav-report-table" style={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  marginBottom: '30px',
                  fontFamily: 'Arial, sans-serif',
                  border: '1px solid black',
                  borderRadius: '10px',
                  boxShadow: '0 2px 5px rgba(0, 0, 0, 0.1)',
                }}>
                  <thead>
                    {schoolData && (
                      <tr className="mdm-chav-table-heading-row">
                        <th colSpan="7" className="mdm-register-report-heading" style={{
                          color: 'black',
                          padding: '5px',
                          borderRadius: '10px 10px 0 0',
                          textAlign: 'center',
                          lineHeight: '0.4',
                          borderBottom: '1px solid black',
                          borderLeft: '1px solid black',
                          borderRight: '1px solid black',
                          borderTop: '1px solid black',
                          fontSize: '13px',
                          position: 'relative' 
                        }}>
                          <p><strong><h6> {schoolData.schoolName}</h6></strong></p>
                          <p>{schoolData.sansthaName}</p>
                          <p>{language === "English" ? "Taluka:" : "तालुका:"} {schoolData.taluka} , {language === "English" ? "Jilha:" : "जिल्हा:"} {schoolData.jilha} </p>
                          <p style={{fontSize:'18px'}}>{language === "English" ? "School Nutrition Scheme" : "शालेय पोषण आहार योजना"}  </p>
                          <p className='Dailyrgposhan' style={{ display: 'inline-block', backgroundColor: '#252729', color: 'white', padding: '10px', borderRadius: '5px', fontSize: '14px' }}>
                            {language === "English" ? "Register about providing cooked food at the school level" : "शिजवुन अन्न देण्याबाबत शाळास्तरावर ठेवण्याची चव नोंदवही"}
                          </p>
                          <p className='Monthname' style={{ position: 'absolute', right: '10px', bottom: '2px', display: 'flex', alignItems: 'center' }}>
  {language === "English" ? "Month: " : "महिना: "}
  
  <select
  id="month-select"
  value={selectedMonth}
  onChange={(e) => setSelectedMonth(Number(e.target.value))}
  style={{
    marginLeft: '10px', paddingTop: '0', marginRight:'-0.9%',
    height: '30px', border: 'none', appearance: 'none',
    background: 'none', padding: '0', outline: 'none',
    cursor: 'pointer', fontSize: '13px', lineHeight: 'normal', width: '80px'
  }}
>
  {months.map((month) => (
    <option key={month.value} value={month.value}>
      {month.label}
    </option>
  ))}
</select>

<select
  id="year-select"
  value={selectedYear}
  onChange={(e) => setSelectedYear(e.target.value)}
  style={{
    paddingTop: '0', height: '30px', border: 'none', appearance: 'none',
    background: 'none', padding: '0', outline: 'none', cursor: 'pointer',
    fontSize: '13px', lineHeight: 'normal'
  }}
>
  <option>2023</option>
  <option>2024</option>
  <option>2026</option>
  <option>2027</option>
  <option>2028</option>
  <option>2029</option>
  <option>2030</option>
  <option>2031</option>
  <option>2032</option>
  <option>2033</option>
</select>


</p>


                        </th>
                      </tr>
                    )}
                    <tr style={{ color: 'black' }}>
                      <th style={{ borderLeft: '1px solid black', width: '100px', ...thstyle, padding: 'auto 0px' }}>{language === "English" ? "Date" : "दिनांक"}</th>
                      <th style={thstyle}>{language === "English" ? "Time of Tasting" : "चव घेतल्याची वेळ"}</th>
                      <th style={thstyle}>{language === "English" ? "Food Distribution Time" : "आहार वाटप वेळ"}</th>
                      <th style={thstyle}>{language === "English" ? "Today's Menu" : "आजचा मेनू"}</th>
                      <th style={thstyle}>{language === "English" ? "Name of the Taster" : "चव घेणाऱ्याचे नाव"}</th>
                      <th style={thstyle}>{language === "English" ? "Comment on Taste" : "चवीबद्दल अभिप्राय"}</th>
                      <th style={thstyle}>{language === "English" ? "Signature of the Taster" : "चव घेणाऱ्याची सही"}</th>
                    </tr>
                  </thead>

                  <tbody>
                    {/* Create 31 empty rows */}
                    {Array.from({ length: 31 }, (_, index) => (
                      <tr key={index}>
                        <td style={{ ...thstylebody, borderLeft: '1px solid black', padding: '15px 0' }}>{index + 1}</td>
                        <td style={thstylebody}></td>
                        <td style={thstylebody}></td>
                        <td style={thstylebody}></td>
                        <td style={thstylebody}></td>
                        <td style={thstylebody}></td>
                        <td style={thstylebody}></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
                <p className="mdm-chav-scroll-hint">
                  {language === "English"
                    ? "Swipe the table horizontally to view all columns"
                    : "सर्व स्तंभ पाहण्यासाठी तक्ता बाजूला सरकवा"}
                </p>

                <div className="mdm-chav-report-footer">
                  <div className="mdm-chav-signature-section">
                    <div className="mdm-chav-signature-block">
                      <p>
                        {language === "English" ? "Principal" : "मुख्याध्यापक"}
                      </p>
                      <p>{language === "English" ? "Signature and Stamp" : "सही व शिक्का"}</p>
                    </div>
                    <div className="mdm-chav-signature-block">
                      <p>
                        {language === "English" ? "President" : "अध्यक्ष"}
                      </p>
                      <p>{language === "English" ? "Village/Ward/School Management Committee" : "ग्राम/वॉर्ड/शाळा व्यवस्थापन समिती"}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mdm-register-print-actions" style={{ textAlign: 'right', marginTop: '20px' }}>
              
              <button className="mdm-register-print-button" onClick={handleDownload} style={{
                  padding: '12px 20px',
                  backgroundColor: '#007BFF',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  fontSize: '16px',
                  boxShadow: '0 2px 5px rgba(0, 0, 0, 0.1)',
                  transition: 'background-color 0.2s ease',
                  marginRight: '10px'
                }}>
                 {language === "English" ? "Download PDF" : "PDF डाउनलोड करा"}
                </button>

              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ChavReport;

const thstyle = {
  fontSize: '14px',
  padding: '0px',
  fontWeight: '600',
  borderBottom: '1px solid black',
  textAlign: 'center',
  borderRight: '1px solid black',
  width: '60px', color:'black'
}

const thstylebody = {
  fontSize: '12px',
  padding: '7px',
  borderBottom: '1px solid black',
  textAlign: 'center',
  color: 'black',
  borderRight: '1px solid black',
}