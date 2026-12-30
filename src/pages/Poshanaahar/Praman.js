import React, { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
// import Sidebar from '../../components/Sidebar';
import AlertMessage from '../../AlertMessage';
import './MdmFormLayout.css';


function CustomForm() {
  const [class1T05vastuValues, setClass1T05vastuValues] = useState({});
  const [class6T08vastuValues, setClass6T08vastuValues] = useState({});

  const language = localStorage.getItem("language");
  const udiseNumber = localStorage.getItem("udiseNumber");
  const [selectedClass, setSelectedClass] = useState('1 To 5');
const [selectedContent, setSelectedContent] = useState('');
const [inputValue, setInputValue] = useState('');
  const [tableData, setTableData] = useState([]);
  const [dropdown2Options, setDropdown2Options] = useState([]);
  const [isQuantityChanged, setIsQuantityChanged] = useState(false);

  const [modalData, setModalData] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [schoolData, setSchoolData] = useState(null); 
  const classMapping = {
    '1 To 5': {
      English: "1 To 5",
      Marathi: "१ ते ५"
    },
    '6 To 8': {
      English: "6 To 8",
      Marathi: "६ ते ८"
    }
  };
  const [alertMessage, setAlertMessage] = useState("");
const [showAlert, setShowAlert] = useState(false);
useEffect(() => {
    if (alertMessage) {
      setShowAlert(true);
      const timeoutId = setTimeout(() => {
        setShowAlert(false);
        setAlertMessage(""); 
      }, 3000);
      return () => clearTimeout(timeoutId);
    }
  }, [alertMessage]);

  useEffect(() => {
    // Fetch contents and table data when component mounts
    fetchContents(selectedClass);
  }, []);
  useEffect(() => {
    if (selectedClass !== '') {
      fetchTableData();
    }
    fetchSchoolData(); 
  }, [selectedClass]);
  
  const handleClassChange = (event) => {
    setSelectedClass(event.target.value);
    fetchContents(event.target.value);
    setSelectedContent(''); // Reset selected content
    setInputValue('');
    fetchTableData();
  };
  
  const handleContentChange = (event) => {
    setSelectedContent(event.target.value);
    setTimeout(() => {
      if (selectedClass !== '') {
        fetchValue(selectedClass, event.target.value);
      }
    }, 100);
  };

  const handleInputChange = (event) => {
    setInputValue(event.target.value);
    setIsQuantityChanged(true); // Mark quantity as changed
  };
  const handleInputKeyDown = (event) => {
  if (event.key === 'Enter') {
    event.preventDefault(); // Prevent the default form submission
  }
};
  const fetchContents = (selectedClass) => {
    const firebaseDatabaseUrl = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/schoolRegister/${udiseNumber}/poshanaahar/praman.json`;
  
    fetch(firebaseDatabaseUrl)
      .then(response => response.json())
      .then(data => {
        const dropdown2Options = [];
        let expensesOption = null;
  
        if (selectedClass === '1 To 5') {
          Object.keys(data['1 To 5']).forEach((content) => {
            if (content === 'Expenses' ||  content === 'खर्च') {
              expensesOption = content; 
            } else {
              dropdown2Options.push(content);
            }
          });
        } else if (selectedClass === '6 To 8') {
          Object.keys(data['6 To 8']).forEach((content) => {
            if (content === 'Expenses' ||  content === 'खर्च') {
              expensesOption = content; 
            } else {
              dropdown2Options.push(content);
            }
          });
        }
        
        // Add expenses option at the end
        if (expensesOption) {
          dropdown2Options.push(expensesOption);
        }
        setDropdown2Options(dropdown2Options);
      })
      .catch(error => {
        console.error('Error fetching data from Firebase:', error);
      });
  };
  
const fetchValue = (selectedClass, selectedContent) => {
  
  if (selectedClass === '' || selectedContent === '') {
    setInputValue('');
    setIsQuantityChanged(false);
    return;
  }

  const firebaseDatabaseUrl = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/schoolRegister/${udiseNumber}/poshanaahar/praman.json`;

  fetch(firebaseDatabaseUrl)
    .then(response => response.json())
    .then(data => {
      let value;
      if (selectedClass === '1 To 5') {
        value = data['1 To 5'][selectedContent];
      } else if (selectedClass === '6 To 8') {
        value = data['6 To 8'][selectedContent];
      }
      setInputValue(value);
      setIsQuantityChanged(false);
    })
    .catch(error => {
      console.error('Error fetching data from Firebase:', error);
    });
};
const fetchTableData = () => {
  const firebaseDatabaseUrl = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/schoolRegister/${udiseNumber}/poshanaahar/praman.json`;

  fetch(firebaseDatabaseUrl)
    .then(response => response.json())
    .then(data => {
      const tableData = [];
      let expensesEntry = null; 

      if (selectedClass === '1 To 5') {
        Object.keys(data['1 To 5']).forEach((content) => {
          if (content === 'Expenses' ||  content === 'खर्च') {
            expensesEntry = {
              class: '1 To 5',
              content,
              quantity: data['1 To 5'][content],
            }; 
          } else {
            tableData.push({
              class: '1 To 5',
              content,
              quantity: data['1 To 5'][content],
            });
          }
        });
      } else if (selectedClass === '6 To 8') {
        Object.keys(data['6 To 8']).forEach((content) => {
          if (content === 'Expenses' ||  content === 'खर्च') {
            expensesEntry = {
              class: '6 To 8',
              content,
              quantity: data['6 To 8'][content],
            }; 
          } else {
            tableData.push({
              class: '6 To 8',
              content,
              quantity: data['6 To 8'][content],
            });
          }
        });
      }

      if (expensesEntry) {
        tableData.push(expensesEntry);
      }


      setTableData(tableData);
    })
    .catch(error => {
      console.error('Error fetching data from Firebase:', error);
    });
};



const DB_NAME = 'SchoolManagementDB';
const SCHOOL_STORE = 'schoolData'; // Add this with your other constants
  const STUDENT_STORE = 'studentData';
  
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

      // Create object stores if they don't exist
      if (!db.objectStoreNames.contains(STUDENT_STORE)) {
        db.createObjectStore(STUDENT_STORE, { keyPath: "id" });
      }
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


  const handleSubmit = (event) => {
    event.preventDefault(); // Prevent default form submission
    const firebaseDatabaseUrl = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/schoolRegister/${udiseNumber}/poshanaahar/praman.json`;
  
    fetch(firebaseDatabaseUrl)
      .then(response => response.json())
      .then(data => {
        if (selectedClass === '1 To 5') {
          // Update the selected content's quantity
          data['1 To 5'][selectedContent] = inputValue;
        } else if (selectedClass === '6 To 8') {
          // Update the selected content's quantity
          data['6 To 8'][selectedContent] = inputValue;
        }
  
        // Send updated data back to Firebase
        return fetch(firebaseDatabaseUrl, {
          method: 'PUT',
          body: JSON.stringify(data),
        });
      })
      .then(response => response.json())
      .then(updatedData => {
        // Optionally, you may want to reset form fields here after a successful update
        setInputValue('');
        setSelectedContent('');
        fetchTableData(); // Refresh the table data to reflect changes
  
        setAlertMessage('Data saved successfully!');
      })
      .catch(error => {
        console.error('Error updating data:', error);
      });
  };
  
  
  const handleReport = () => {
    const filteredData = tableData.filter(row => row.class === selectedClass);    
    const defaultQuantities = selectedClass === '1 To 5' ? class1T05vastuValues : class6T08vastuValues;
    const filteredDataWithDefaults = filteredData.map(row => {
      const defaultQuantity = defaultQuantities[row.content];
      return {
        ...row,
        quantity: defaultQuantity || row.quantity,
      };
    });
    setModalData(filteredDataWithDefaults);
    setShowModal(true);
  };



  const closeModal = () => {
    setShowModal(false); 
  };


  const handleDownloadPdf = () => {
    try {
      const classFileName = selectedClass.toLowerCase().replace(/\s+/g, '-');
      const pageWidth = 1240;
      const pageHeight = 1754;
      const left = 60;
      const right = pageWidth - 60;
      const tableWidth = right - left;
      const columnWidths = [130, 650, tableWidth - 780];
      const lineHeight = 30;
      const padding = 16;
      const rows = modalData.length
        ? modalData.map((row, index) => [String(index + 1), row.content || '', String(row.quantity ?? '')])
        : [['-', language === 'English' ? 'No records found.' : 'नोंदी उपलब्ध नाहीत.', '-']];
      const canvas = document.createElement('canvas');
      canvas.width = pageWidth;
      canvas.height = pageHeight;
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('Could not initialize the report canvas');
      }

      const wrapText = (value, maxWidth) => {
        const words = String(value).split(/\s+/).filter(Boolean);
        const lines = [];
        let line = '';
        words.forEach(word => {
          const candidate = line ? `${line} ${word}` : word;
          if (line && context.measureText(candidate).width > maxWidth) {
            lines.push(line);
            line = word;
          } else {
            line = candidate;
          }
        });
        if (line) lines.push(line);
        return lines.length ? lines : [''];
      };

      const drawPageHeading = (isFirstPage, pageNumber) => {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, pageWidth, pageHeight);
        let y = 95;

        if (isFirstPage && schoolData) {
          context.textAlign = 'center';
          context.fillStyle = '#07365f';
          context.font = 'bold 34px "Nirmala UI", "Noto Sans Devanagari", Arial, sans-serif';
          context.fillText(schoolData.schoolName || '', pageWidth / 2, y);
          y += 46;
          context.fillStyle = '#172b3f';
          context.font = '26px "Nirmala UI", "Noto Sans Devanagari", Arial, sans-serif';
          context.fillText(schoolData.sansthaName || '', pageWidth / 2, y);
          y += 40;
          context.font = '22px "Nirmala UI", "Noto Sans Devanagari", Arial, sans-serif';
          const location = language === 'English'
            ? `Taluka: ${schoolData.taluka || '-'}   District: ${schoolData.jilha || '-'}`
            : `तालुका: ${schoolData.taluka || '-'}   जिल्हा: ${schoolData.jilha || '-'}`;
          context.fillText(location, pageWidth / 2, y);
          y += 36;
          const contact = language === 'English'
            ? `Mobile: ${schoolData.mobileNumber || '-'}   Email: ${schoolData.email || '-'}`
            : `मोबाइल: ${schoolData.mobileNumber || '-'}   ईमेल: ${schoolData.email || '-'}`;
          wrapText(contact, tableWidth).forEach(line => {
            context.fillText(line, pageWidth / 2, y);
            y += 32;
          });
        }

        y += 20;
        context.fillStyle = '#07365f';
        context.font = 'bold 30px "Nirmala UI", "Noto Sans Devanagari", Arial, sans-serif';
        const reportTitle = language === 'English'
          ? `Nutritional intake (Class ${classMapping[selectedClass].English})`
          : `पोषण आहार प्रमाण (वर्ग ${classMapping[selectedClass].Marathi})`;
        context.textAlign = 'center';
        context.fillText(reportTitle, pageWidth / 2, y);
        y += 65;

        context.fillStyle = '#617487';
        context.font = '20px Arial, sans-serif';
        context.fillText(`Page ${pageNumber}`, pageWidth / 2, pageHeight - 38);
        return y;
      };

      const drawTableHeader = y => {
        const labels = language === 'English'
          ? ['Sr.No', 'Grain content', 'Amount (in grams)']
          : ['क्रमांक', 'धान्याची सामग्री', 'प्रमाण (ग्रॅम मध्ये)'];
        const headerHeight = 76;
        context.fillStyle = '#07365f';
        context.fillRect(left, y, tableWidth, headerHeight);
        context.font = 'bold 23px "Nirmala UI", "Noto Sans Devanagari", Arial, sans-serif';
        context.fillStyle = '#ffffff';
        context.textAlign = 'center';
        let x = left;
        labels.forEach((label, index) => {
          const lines = wrapText(label, columnWidths[index] - padding * 2);
          lines.forEach((line, lineIndex) => {
            context.fillText(line, x + columnWidths[index] / 2, y + 30 + lineIndex * lineHeight);
          });
          x += columnWidths[index];
        });
        context.strokeStyle = '#aebdcc';
        context.lineWidth = 2;
        context.strokeRect(left, y, tableWidth, headerHeight);
        context.beginPath();
        context.moveTo(left + columnWidths[0], y);
        context.lineTo(left + columnWidths[0], y + headerHeight);
        context.moveTo(left + columnWidths[0] + columnWidths[1], y);
        context.lineTo(left + columnWidths[0] + columnWidths[1], y + headerHeight);
        context.stroke();
        return y + headerHeight;
      };

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      let pageNumber = 1;
      let hasPdfPage = false;
      let y = drawTableHeader(drawPageHeading(true, pageNumber));

      const addCanvasPage = () => {
        if (hasPdfPage) {
          pdf.addPage();
        }
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.94), 'JPEG', 0, 0, 210, 297);
        hasPdfPage = true;
      };

      rows.forEach((row, rowIndex) => {
        context.font = '23px "Nirmala UI", "Noto Sans Devanagari", Arial, sans-serif';
        const cellLines = row.map((value, index) => wrapText(value, columnWidths[index] - padding * 2));
        const rowHeight = Math.max(72, ...cellLines.map(lines => lines.length * lineHeight + padding * 2));
        if (y + rowHeight > pageHeight - 90) {
          addCanvasPage();
          pageNumber += 1;
          y = drawTableHeader(drawPageHeading(false, pageNumber));
        }

        if (rowIndex % 2 === 1) {
          context.fillStyle = '#f5f8fb';
          context.fillRect(left, y, tableWidth, rowHeight);
        }
        context.strokeStyle = '#aebdcc';
        context.lineWidth = 2;
        context.strokeRect(left, y, tableWidth, rowHeight);
        let x = left;
        cellLines.forEach((lines, columnIndex) => {
          context.fillStyle = '#172b3f';
          context.textAlign = 'center';
          lines.forEach((line, lineIndex) => {
            context.fillText(line, x + columnWidths[columnIndex] / 2, y + padding + lineHeight * (lineIndex + 0.7));
          });
          x += columnWidths[columnIndex];
          if (columnIndex < cellLines.length - 1) {
            context.beginPath();
            context.moveTo(x, y);
            context.lineTo(x, y + rowHeight);
            context.stroke();
          }
        });
        y += rowHeight;
      });

      addCanvasPage();
      const pdfBlob = pdf.output('blob');
      if (!pdfBlob.size) {
        throw new Error('Generated Quantity report PDF is empty');
      }
      const pdfUrl = URL.createObjectURL(pdfBlob);
      const downloadLink = document.createElement('a');
      downloadLink.href = pdfUrl;
      downloadLink.download = `nutritional-intake-${classFileName}.pdf`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(pdfUrl), 10000);
    } catch (error) {
      console.error('Failed to download Quantity report PDF:', error);
      setAlertMessage('Failed to download the PDF report. Please try again.');
    }
  };
  const containerStyle = {
    maxWidth: '800px',
    margin: ' auto',
    marginTop: '12px',
    padding: '30px',
    boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)',
    borderRadius: '5px',
    backgroundColor: '#fff',
    border:'1px solid gray',
    marginBottom:'2%'
  };  
  const labelStyle = {
    marginBottom: '5px',
    fontSize:'14px'
  };

  const inputStyle = {
    marginTop: '10px',
    width: '130px',
    maxWidth: '300px',
    height:'35px', 
    marginRight: '20px', 
    fontSize:'14px', 
    padding:'8px',
    borderRadius:'5px',
    border:'1px solid gray'
  };
  const tableStyle = {
    marginTop: '5px',
    width: '100%',
    borderCollapse: 'collapse'
  };

  return (
    <div>
      {/* <Sidebar /> */}
      <AlertMessage message={alertMessage} show={showAlert}/>
      <div className='main-content-of-page mdm-form-page'>
      <div className="mdm-form-card" style={containerStyle}>
        <h3 className='text-center mb-5'>{language === "English" ? " Quantity  " : " प्रमाण "}</h3>

     <form className="mdm-praman-form" onSubmit={handleSubmit}>
        <div className="mdm-form-grid mdm-praman-controls">
          <div className="mdm-form-field">
            <label htmlFor="class" style={labelStyle}>{language === "English" ? " Class  " : " वर्ग "} : </label>
            <select id="class" name="class" value={selectedClass} onChange={handleClassChange}
 style={inputStyle}>
  <option value="">{language === "English" ? " Select Class  " : " वर्ग निवडा"} </option>
  <option value="1 To 5">{language === "English" ? " 1 To 5  " : " १ ते ५ "}</option>
  <option value="6 To 8">{language === "English" ? " 6 To 8  " : " ६ ते ८ "}</option>
</select>

          </div>
          
          <div className="mdm-form-field">
            <label htmlFor="content" style={labelStyle}> {language === "English" ? " Contents  " : " सामग्री "} :</label>
            <select id="content" name="content"  value={selectedContent} onChange={handleContentChange} style={inputStyle}>
  <option value=""> {language === "English" ? " Select Content  " : " सामग्री निवडा"} </option>
  {dropdown2Options.map((option, index) => (
    <option key={index} value={option}>{option}</option>
  ))}
</select>
          </div>

          <div className="mdm-form-field">
            <label htmlFor="inputValue" style={labelStyle}> {language === "English" ? " Quantity(In Gram) (1 gram = 0.001 kg) " : " प्रमाण (ग्रॅम मध्ये) (1 gram = 0.001 kg) "} : </label>
            <input type="text"  id="inputValue"  name="inputValue"  value={inputValue}  onChange={handleInputChange}  onKeyDown={handleInputKeyDown} style={inputStyle}/>
          </div>
        </div>
        <div className="mdm-form-actions">
    {selectedContent && isQuantityChanged && (
    <button type="submit" style={{ padding: '8px 15px', backgroundColor: '#0876d1', color: '#fff', border: 'none', borderRadius: '4px'}}>
      Update
    </button>
  )}
    <button type="button" onClick={handleReport} style={{ padding: '8px 10px', backgroundColor: '#0876d1', color: '#fff', border: 'none', borderRadius: '4px' }}>
        Report
    </button>
</div>
      </form>

<hr style={{marginTop:'30px'}}/>
       <div style={{ marginTop: '30px'}}>
       <p className='text-center' style={{fontSize:'12px'}}>{language === "English" ? "The Following Quantities Are Per Student" : "खालील प्रमाण प्रति विद्यार्थी आहे"}</p>
    

<div className="mdm-table-scroll">
<table className="mdm-data-table" style={tableStyle}>
  <thead>
    <tr>
      <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', fontWeight: '600', color: 'black' }}>{language === "English" ? "Class" : "वर्ग"}</th>
      <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', fontWeight: '600', color: 'black' }}>{language === "English" ? "Contents" : "सामग्री"}</th>
      <th style={{ border: '1px solid black', padding: '8px', textAlign: 'center', fontWeight: '600', color: 'black' }}>{language === "English" ? "Quantity (in grams)" : "प्रमाण (ग्रॅम मध्ये)"}</th>
    </tr>
  </thead>
  <tbody>
    {tableData.map((row, index) => (
      <tr key={index}>
        <td style={{ border: '1px solid black', padding: '8px', textAlign: 'center' }}> {language === "English" ? 
    `${classMapping[row.class].English}` : 
    `${classMapping[row.class].Marathi}`}
    </td>
        <td style={{ border: '1px solid black', padding: '8px', textAlign: 'center' }}>{row.content}</td>
        <td style={{ border: '1px solid black', padding: '8px', textAlign: 'center' }}>{row.quantity}</td>
      </tr>
    ))}
  </tbody>
</table>
</div>
      </div>
</div>
        {showModal && (
          <div className="mdm-report-overlay">
            <div className="mdm-report-dialog">
              <div className="praman-report-content">
                {/* Table for Report Data */}
                <div className="mdm-report-table-scroll">
                <table className="mdm-report-table">
                  {/* Header as part of the Table */}
                  <thead>
                    {schoolData && (
                      <tr>
                        <th colSpan="3" className="mdm-report-heading">
                          <h4>{schoolData.schoolName}</h4>
                          <p>{schoolData.sansthaName}</p>
                          <p>{language === "English" ? "Taluka:" : "तालुका:"} {schoolData.taluka} , {language === "English" ? "Jilha:" : "जिल्हा:"} {schoolData.jilha} </p>
                          <p>{language === "English" ? "Mobile Number:" : "मोबाइल नंबर:"} {schoolData.mobileNumber} , {language === "English" ? "Email:" : "ईमेल:"} {schoolData.email}</p>

                          <p className="mdm-report-title">
                            {language === "English" ? "Nutritional intake" : "पोषण आहार प्रमाण"}  {language === "English" ? 
    `( Class ${classMapping[selectedClass].English})` : 
    `( वर्ग ${classMapping[selectedClass].Marathi})`}
                          </p>
                        </th>
                      </tr>
                    )}
                    {/* Column Headers */}
                    <tr style={{ color: 'black' }}>
                      <th style={{
                        padding: '10px',
                        fontWeight: 'bold',
                        borderBottom: '1px solid black',
                        textAlign: 'center',
                        borderLeft: '1px solid black',
                        borderRight: '1px solid black', color:'black'
                      }}>{language === "English" ? "Sr.No" : "क्रमांक"}</th>
                      <th style={{
                        padding: '10px',
                        fontWeight: 'bold',
                        borderBottom: '1px solid black',
                        textAlign: 'center',
                        borderRight: '1px solid black',color:'black'
                      }}>{language === "English" ? "Grain content" : "धान्याची सामग्री"}</th>
                      <th style={{
                        padding: '10px',
                        fontWeight: 'bold',
                        borderBottom: '1px solid black',
                        textAlign: 'center',
                        borderRight: '1px solid black',color:'black'
                      }}>{language === "English" ? "Amount (in grams)" : "प्रमाण (ग्रॅम मध्ये)"}</th>
                    </tr>
                  </thead>

                  {/* Table Body */}
                  <tbody>
    {modalData.map((row, index) => (
        <tr key={index}>
            <td style={{
                padding: '7px',
                borderBottom: '1px solid black',
                textAlign: 'center',
                fontWeight: '500',
                borderRight: '1px solid black',
                borderLeft: '1px solid black',
            }}>{index + 1}</td>
            <td style={{
                padding: '7px',
                borderBottom: '1px solid black',
                textAlign: 'center',
                color: 'black',
                borderRight: '1px solid black',
            }}>{row.content}</td>
            <td style={{
                padding: '7px',
                borderBottom: '1px solid black',
                textAlign: 'center',
                color: 'black',
                borderRight: '1px solid black',
            }}>{row.quantity}</td>
        </tr>
    ))}
</tbody>

                </table>
                </div>
              </div>

              <div className="mdm-report-actions">
                <button type="button" className="mdm-report-download" onClick={handleDownloadPdf}>
         {language === "English" ? "Download PDF" : "PDF डाउनलोड करा"}
        </button>

                <button type="button" className="mdm-report-close" onClick={closeModal}>
               {language === "English" ? "Close" : " बंद करा"}                          
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CustomForm;
