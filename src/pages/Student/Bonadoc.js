

import React, { useRef, useState, useEffect } from "react";
import firebase from "firebase/compat/app";
import "firebase/compat/storage";
import AlertMessage from "../../AlertMessage";
import moment from 'moment';
import 'firebase/compat/database';
import Watermark from '../../assets/images/Watermark.png'


function Bonadoc({ submitted, formData, isStudentActive }) {
  const [schoolData, setSchoolData] = useState(null);
  const [isMobileView, setIsMobileView] = useState(false);
  const [isFreeTrial, setIsFreeTrial] = useState(false); // Added state for free trial status
  const [currentThemeIndex, setCurrentThemeIndex] = useState(0);
  const [isDefaultTheme, setIsDefaultTheme] = useState(false);

  // console.log("formdata", formData);

  const language = localStorage.getItem("language") || "English";
  const [logoURL, setLogoURL] = useState("");
  const [logoURL2, setLogoURL2] = useState("");
  const [loading, setLoading] = useState(true);
  const udiseNumber = localStorage.getItem("udiseNumber");


  const affiliationRef = useRef(null);
  const recognitionRef = useRef(null);
  const [isStacked, setIsStacked] = useState(false);

  useEffect(() => {
    const checkWidth = () => {
      if (affiliationRef.current && recognitionRef.current) {
        const totalWidth = affiliationRef.current.offsetWidth + recognitionRef.current.offsetWidth;
        const availableWidth = 7.6 * 96 - 200; // Assuming 7.6 inches width and 100px logos on each side (200px total)
        setIsStacked(totalWidth > availableWidth);
      }
    };
    checkWidth();
    window.addEventListener('resize', checkWidth);
    return () => window.removeEventListener('resize', checkWidth);
  }, [schoolData, formData]);

  const [alertMessage, setAlertMessage] = useState("");
  const [showAlert, setShowAlert] = useState(false);

  const [duplicate, setDuplicate] = useState(false);
  const openIndexedDB = () => {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('SchoolManagementDB');

      request.onerror = (event) => {
        console.error('Database error:', event.target.error);
        reject('Error opening IndexedDB');
      };

      request.onsuccess = (event) => {
        resolve(event.target.result);
      };

      // If the database doesn't exist yet, create it
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('studentData')) {
          db.createObjectStore('studentData', { keyPath: 'id' });
        }
      };
    });
  };


  // Fetch pack activation status from Firebase
  useEffect(() => {
    if (udiseNumber) {
      const dbRef = firebase.database().ref(`/Admin/${udiseNumber}`);
      dbRef.once('value').then((snapshot) => {
        const data = snapshot.val();
        if (data && data.packActivated === "freeTrial") {
          setIsFreeTrial(true);
        } else {
          setIsFreeTrial(false);
        }
      }).catch(error => {
        console.error("Error fetching pack activation status:", error);
      });
    }
  }, [udiseNumber]);



  const [isCollege, setIsCollege] = useState(true);
  const [isSchool, setIsSchool] = useState(true);
  const [isPrincipal, setIsPrincipal] = useState(true);
  const [isDean, setIsDean] = useState(true);

  const institutionWordEnglish = isCollege && isSchool
    ? "school/college"
    : isCollege
      ? "college"
      : isSchool
        ? "school"
        : "school/college";

  const institutionWordMarathi = isCollege && isSchool
    ? "शाळेत/कॉलेजमध्ये"
    : isCollege
      ? "कॉलेजमध्ये"
      : isSchool
        ? "शाळेत"
        : "शाळेत/कॉलेजमध्ये";

  const formatDOB = (dob) => {
    if (!dob) return '-';
    const m = moment(dob);
    return m.isValid() ? m.format('DD-MM-YYYY') : dob;
  };

  useEffect(() => {
    const fetchDefaultSettings = async () => {
      try {
        const db = await openIndexedDB();
        const transaction = db.transaction(['defaultSettings'], 'readonly');
        const objectStore = transaction.objectStore('defaultSettings');
        const request = objectStore.get('defaultSettings');

        request.onsuccess = (event) => {
          const data = event.target.result;

          if (data) {
            console.log("data", data);

            setIsCollege(data.isCollege)
            setIsDean(data.isDean)
            setIsPrincipal(data.isPrincipal)
            setIsSchool(data.isSchool)
          } else {
            console.warn("No default settings found for the key 'defaultSettings'.");
          }
        };

        request.onerror = (event) => {
          console.error("Error fetching default settings:", event.target.error);
        };
      } catch (error) {
        console.error('Error fetching default year:', error);
      }
    }
    fetchDefaultSettings();
  }, [udiseNumber]);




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
    if (udiseNumber) {
      fetchSchoolData(udiseNumber);
    }
  }, []);


  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth <= 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize); // Clean up event listener
  }, []);

  const fetchSchoolData = async (udiseNumber) => {
    try {
      const request = indexedDB.open('SchoolManagementDB'); // Use your actual DB name and version

      request.onsuccess = async (event) => {
        const db = event.target.result;
        const transaction = db.transaction(['schoolData'], 'readonly');
        const objectStore = transaction.objectStore('schoolData');
        const request = objectStore.get(udiseNumber);

        request.onsuccess = (event) => {
          const data = event.target.result;
          if (data) {
            setSchoolData(data);
            setLogoURL(data.schoolLogo); // Set the logo URL
            setLogoURL2(data.schoolLogo2); // Set the logo URL
          }
          setLoading(false);
        };

        request.onerror = (event) => {
          console.error("Error fetching school data:", event.target.error);
          setLoading(false);
        };
      };

      request.onerror = (event) => {
        console.error("Error opening IndexedDB:", event.target.error);
      };
    } catch (error) {
      console.error("Error fetching school data:", error);
      setLoading(false);
    }
  };
  useEffect(() => {
    console.log("isCollege:", isCollege, "isSchool:", isSchool);
  }, [isCollege, isSchool]);

  const certificateContainerStyle = {
    position: "absolute",
    top: "0.9in",
    right: "0.30in",
    width: "7.6in",
    minHeight: "5.35in",
    height: "auto",
    padding: "0.14in",
    display: "flex",
    flexDirection: "column",
    fontFamily: "'NotoSansDevanagari', sans-serif",
    border: "0.03in solid black",
    boxSizing: "border-box",
    backgroundColor: "#fff",
    WebkitPrintColorAdjust: "exact",
    printColorAdjust: "exact"
  };

  const renderCertificateLogos = (showRightLogo = true) => (
    <>
      {logoURL && (
        <div
          style={{
            position: "absolute",
            top: '0.14in',
            left: "0.14in",
            zIndex: 2,
          }}
        >
          <img
            src={logoURL}
            alt="School Logo"
            style={{ width: '72px', height: '72px', objectFit: "contain" }}
          />
        </div>
      )}
      {showRightLogo && logoURL2 && (
        <div
          style={{
            position: "absolute",
            top: '0.14in',
            right: "0.14in",
            zIndex: 2,
          }}
        >
          <img
            src={logoURL2}
            alt="School Logo"
            style={{ width: '72px', height: '72px', objectFit: "contain" }}
          />
        </div>
      )}
    </>
  );

  const renderCertificateTitleBar = () => (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '3px 0 2px 0', zIndex: 1 }}>
      <div style={{ position: 'absolute', left: 0, right: 0, height: 0, borderTop: '2px solid black', zIndex: 0 }}></div>
      <div
        style={{
          zIndex: 1,
          backgroundColor: 'black',
          color: 'white',
          border: '2px solid black',
          borderRadius: '12px',
          padding: '3px 20px',
          fontSize: '15px',
          fontWeight: 'bold',
          letterSpacing: '0.5px',
          WebkitPrintColorAdjust: 'exact',
          printColorAdjust: 'exact'
        }}
      >
        {language === "English" ? "Bonafide Certificate" : "बोनाफाईड प्रमाणपत्र"}
      </div>
    </div>
  );

  const renderTrialWatermark = () => (
    isFreeTrial ? (
      <img
        src={Watermark}
        alt="Free Trial Watermark"
        style={{
          position: "absolute",
          top: "60%",
          left: "50%",
          transform: "translate(-50%, -50%) rotate(10deg)",
          width: "50%",
          opacity: 0.2,
          pointerEvents: "none",
          zIndex: 0
        }}
      />
    ) : null
  );

  const renderCertificateFooter = (showClassTeacher = false) => (
    <div
      style={{
        marginTop: 'auto',
        paddingTop: '8px',
        paddingLeft: '0.25in',
        paddingRight: '0.25in',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
        gap: '12px',
        fontSize: '14px',
        textAlign: 'center',
        position: 'relative',
        zIndex: 1,
      }}
    >
      {/* College Official Seal Area at Bottom-Left */}
      <div style={{ minWidth: showClassTeacher ? '130px' : '140px', textAlign: 'center' }}>
        <div style={{ height: '38px' }}></div>
        <p style={{ margin: 0, color: '#555', fontSize: '13px', lineHeight: '1.25' }}>
          {isCollege && isSchool
            ? language === "English" ? "College/School" : "कॉलेज/शाळा"
            : isCollege
              ? language === "English" ? "College" : "कॉलेज"
              : isSchool
                ? language === "English" ? "School" : "शाळा"
                : language === "English" ? "College/School" : "कॉलेज/शाळा"
          }
          <br />
          {language === "English" ? "(Official Seal)" : "(अधिकृत शिक्का)"}
        </p>
      </div>

      {showClassTeacher && (
        <div style={{ minWidth: '130px', textAlign: 'center' }}>
          <div style={{ height: '48px' }}></div>
          <div style={{ borderTop: '1px solid black', width: '100%', marginBottom: '4px' }}></div>
          <p style={{ margin: 0, fontWeight: 'bold', fontSize: '14px', color: '#000', whiteSpace: 'nowrap' }}>
            {language === "English" ? "Class Teacher" : "वर्गशिक्षक"}
          </p>
        </div>
      )}

      {/* Dedicated Signature Area at Bottom-Right */}
      <div style={{ minWidth: '180px', textAlign: 'center' }}>
        <div style={{ height: '48px' }}></div>
        <div style={{ borderTop: '1px solid black', width: '100%', marginBottom: '4px' }}></div>
        <p style={{ margin: 0, fontWeight: 'bold', fontSize: '14px', color: '#000', whiteSpace: 'nowrap' }}>
          {isPrincipal
            ? language === "English" ? "Principal / Headmaster" : "प्राचार्य / मुख्याध्यापक"
            : language === "English" ? "Headmaster" : "मुख्याध्यापक"
          }
        </p>
      </div>
    </div>
  );

  const renderContent = () => {
    if (!schoolData || !formData) return null;

    return (
      <div className="bonafide-certificate-container" style={certificateContainerStyle}>
        {renderCertificateLogos(true)}

        {/* Header Information */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', minHeight: '0.82in', justifyContent: 'center', padding: '0 88px', position: 'relative', zIndex: 1 }}>
          {schoolData.sansthaName && (
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 'bold',
                overflowWrap: 'break-word',
                wordBreak: 'break-word',
                textTransform: 'uppercase',
                margin: '0',
                lineHeight: '1.2'
              }}
            >
              {schoolData.sansthaName}
            </div>
          )}
          <div
            style={{
              fontSize: '19.5px',
              fontWeight: 'bold',
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
              color: '#03365e',
              margin: '2px 0',
              lineHeight: '1.18'
            }}
          >
            {schoolData.schoolName}
          </div>
          <div style={{ fontSize: '13px', color: '#111', lineHeight: '1.25' }}>
            <p style={{ margin: "1px 0" }}>
              <b>{language === "English" ? "Taluka : " : "तालुका : "}</b>
              {schoolData.taluka || '-'},&nbsp;
              <b>{language === "English" ? "District : " : "जिल्हा : "}</b>
              {schoolData.jilha || '-'}
            </p>
            <p style={{ margin: "1px 0" }}>
              <b>{language === "English" ? "UDISE No : " : "UDISE क्र : "}</b>
              {schoolData.udiseNumber || '-'},&nbsp;
              <b>{language === "English" ? "Board : " : "बोर्ड : "}</b>
              {schoolData.boardName || '-'}
            </p>
            {(schoolData.sanlagnataKramank || schoolData.schoolCode) && (
              <p style={{ margin: "1px 0" }}>
                {schoolData.sanlagnataKramank && (
                  <span>
                    <b>{language === "English" ? "Affiliation No : " : "संलग्नता क्र : "}</b>
                    {schoolData.sanlagnataKramank}&nbsp;&nbsp;
                  </span>
                )}
                {schoolData.schoolCode && (
                  <span>
                    <b>{language === "English" ? "School Code : " : "शाळा कोड : "}</b>
                    {schoolData.schoolCode}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {renderCertificateTitleBar()}

        {/* O.W. No. and Date Row (below the line) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '0 15px', fontSize: '14.5px', margin: '2px 0', position: 'relative', zIndex: 1 }}>
          <div>
            {formData.showOwtId === true && (
              <span>
                <b>{language === "English" ? "O.W. No. : " : "जावक क्र. : "}</b>
                {formData.owtId || '-'}
              </span>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <b>{language === "English" ? "Date : " : "दिनांक : "}</b>
            {formData.date && moment(formData.date).isValid() ? moment(formData.date).format('DD-MM-YYYY') : moment().format('DD-MM-YYYY')}
          </div>
        </div>

        {/* Reference Numbers Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '0 15px', fontSize: '14.5px', margin: '2px 0', position: 'relative', zIndex: 1 }}>
          <div style={{ minWidth: 0, overflowWrap: 'break-word' }}>
            <p style={{ margin: '1.5px 0' }}>
              <b>{language === "English" ? "GR. No. : " : "रजिस्टर क्र : "}</b>
              {formData.registerno || '-'}
            </p>
            <p style={{ margin: '1.5px 0' }}>
              <b>{language === "English" ? "Pen No : " : "पेन आयडी : "}</b>
              {formData.panId || '-'}
            </p>
          </div>
          <div style={{ textAlign: 'right', minWidth: 0, overflowWrap: 'break-word' }}>
            <p style={{ margin: '1.5px 0' }}>
              <b>{language === "English" ? "Aadhar No : " : "आधार क्र : "}</b>
              {formData.stdAdharNo || '-'}
            </p>
            <p style={{ margin: '1.5px 0' }}>
              <b>{language === "English" ? "Apaar Id : " : "अपार आयडी : "}</b>
              {formData.aparId || '-'}
            </p>
          </div>
        </div>

        {renderTrialWatermark()}

        {/* Certification Statement */}
        <div style={{ textAlign: 'center', margin: '2px 0', fontSize: '15px', fontWeight: '600', position: 'relative', zIndex: 1 }}>
          {language === "English" ? "It is certified that" : "प्रमाणित करण्यात येते की"}
        </div>

        {/* Student Details */}
        <div style={{ padding: '0 15px', fontSize: '14.5px', lineHeight: '1.42', position: 'relative', zIndex: 1 }}>
          <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
            <strong>{language === "English" ? "Full name of student : " : "विद्यार्थ्याचे पूर्ण नाव : "}</strong>
            {[formData.stdName, formData.stdFather, formData.stdSurname].filter(Boolean).join(' ') || '-'}
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', margin: '2px 0' }}>
            <div style={{ flex: '1 1 55%', minWidth: 0, overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Mother's name : " : "आईचे नाव : "}</strong>
              {formData.stdMother || '-'}
            </div>
            <div style={{ flex: '1 1 45%', minWidth: 0, overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Date of Birth : " : "जन्मतारीख : "}</strong>
              {formatDOB(formData.dob)}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', margin: '2px 0' }}>
            <div style={{ flex: '1 1 55%', minWidth: 0, overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Academic Year : " : "शैक्षणिक वर्ष : "}</strong>
              {formData.educationalYear || '-'}
            </div>
            <div style={{ flex: '1 1 45%', minWidth: 0, overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Class : " : "वर्ग : "}</strong>
              {formData.class || '-'}&nbsp;&nbsp;
              <strong>{language === "English" ? "Division : " : "तुकडी : "}</strong>
              {formData.division || '-'}
            </div>
          </div>

          <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
            <strong>{language === "English" ? "Caste and Religion : " : "जात व धर्म : "}</strong>
            {[formData.religion, formData.caste].filter(Boolean).join(', ') || '-'}
          </p>

          <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
            <strong>{language === "English" ? "Reason : " : "कारण : "}</strong>
            {formData.reason || '-'}
          </p>
        </div>

        {/* Declaration Paragraph */}
        <p style={{ padding: '0 15px', margin: '4px 0 0 0', fontSize: '13.5px', lineHeight: '1.4', textAlign: 'justify', position: 'relative', zIndex: 1 }}>
          {language === "English"
            ? `This student belongs to our ${institutionWordEnglish} and all the information given above is correct. According to our information, ${formData.gender === 'male' ? 'his' : 'her'} behavior is satisfactory.`
            : `वरील विद्यार्थी आमच्या ${institutionWordMarathi} शिकत आहे आणि वर दिलेली सर्व माहिती योग्य आहे. आमच्या माहितीप्रमाणे ${formData.gender === 'male' ? 'त्याचे' : 'तिचे'} वर्तन समाधानकारक आहे.`}
        </p>

        {renderCertificateFooter(false)}
      </div>
    );
  };

  const renderContent2 = () => {
    if (!schoolData || !formData) return null;

    return (
      <div className="bonafide-certificate-container" style={certificateContainerStyle}>
        {renderCertificateLogos(true)}

        {/* Header Information */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', minHeight: '0.82in', justifyContent: 'center', padding: '0 88px', position: 'relative', zIndex: 1 }}>
          {schoolData.sansthaName && (
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 'bold',
                overflowWrap: 'break-word',
                wordBreak: 'break-word',
                textTransform: 'uppercase',
                margin: '0',
                lineHeight: '1.2'
              }}
            >
              {schoolData.sansthaName}
            </div>
          )}
          <div
            style={{
              fontSize: '19.5px',
              fontWeight: 'bold',
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
              color: '#03365e',
              margin: '2px 0',
              lineHeight: '1.18'
            }}
          >
            {schoolData.schoolName}
          </div>
          <div style={{ fontSize: '13px', color: '#111', lineHeight: '1.25' }}>
            <p style={{ margin: "1px 0" }}>
              <b>{language === "English" ? "Taluka : " : "तालुका : "}</b>
              {schoolData.taluka || '-'},&nbsp;
              <b>{language === "English" ? "District : " : "जिल्हा : "}</b>
              {schoolData.jilha || '-'}
            </p>
            <p style={{ margin: "1px 0" }}>
              <b>{language === "English" ? "UDISE No : " : "UDISE क्र : "}</b>
              {schoolData.udiseNumber || '-'},&nbsp;
              <b>{language === "English" ? "Board : " : "बोर्ड : "}</b>
              {schoolData.boardName || '-'}
            </p>
            {(schoolData.sanlagnataKramank || schoolData.manyataKramank) && (
              <p style={{ margin: "1px 0" }}>
                {schoolData.sanlagnataKramank && (
                  <span>
                    <b>{language === "English" ? "Affiliation No : " : "संलग्नता क्र : "}</b>
                    {schoolData.sanlagnataKramank}&nbsp;&nbsp;
                  </span>
                )}
                {schoolData.manyataKramank && (
                  <span>
                    <b>{language === "English" ? "Recognition No : " : "मान्यता क्र : "}</b>
                    {schoolData.manyataKramank}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {renderCertificateTitleBar()}

        {/* O.W. No. and Date Row (below the line) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '0 15px', fontSize: '14.5px', margin: '2px 0', position: 'relative', zIndex: 1 }}>
          <div>
            {formData.showOwtId === true && (
              <span>
                <b>{language === "English" ? "O.W. No. : " : "जावक क्र. : "}</b>
                {formData.owtId || '-'}
              </span>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <b>{language === "English" ? "Date : " : "दिनांक : "}</b>
            {formData.date && moment(formData.date).isValid() ? moment(formData.date).format('DD-MM-YYYY') : moment().format('DD-MM-YYYY')}
          </div>
        </div>

        {/* Reference Numbers Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px', padding: '0 15px', fontSize: '14.5px', margin: '2px 0', position: 'relative', zIndex: 1 }}>
          <div style={{ minWidth: 0, overflowWrap: 'break-word' }}>
            <p style={{ margin: '1.5px 0' }}>
              <b>{language === "English" ? "GR. No. : " : "रजिस्टर क्र : "}</b>
              {formData.registerno || '-'}
            </p>
            <p style={{ margin: '1.5px 0' }}>
              <b>{language === "English" ? "Class : " : "वर्ग : "}</b>
              {formData.class || '-'}&nbsp;&nbsp;
              <b>{language === "English" ? "Division : " : "तुकडी : "}</b>
              {formData.division || '-'}
            </p>
          </div>
          <div style={{ textAlign: 'right', minWidth: 0, overflowWrap: 'break-word' }}>
            <p style={{ margin: '1.5px 0' }}>
              <b>{language === "English" ? "Aadhar No : " : "आधार क्र : "}</b>
              {formData.stdAdharNo || '-'}
            </p>
            <p style={{ margin: '1.5px 0' }}>
              <b>{language === "English" ? "Academic Year : " : "शैक्षणिक वर्ष : "}</b>
              {formData.educationalYear || '-'}
            </p>
          </div>
        </div>

        {renderTrialWatermark()}

        {/* Certification Heading */}
        <div style={{ textAlign: 'center', margin: '2px 0', fontSize: '15px', fontWeight: '600', position: 'relative', zIndex: 1 }}>
          {language === "English" ? "It is certified that" : "प्रमाणित करण्यात येते की"}
        </div>

        {/* Student Details */}
        <div style={{ padding: '0 15px', fontSize: '14.5px', lineHeight: '1.42', position: 'relative', zIndex: 1 }}>
          <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
            <strong>{language === "English" ? "Full name of student : " : "विद्यार्थ्याचे पूर्ण नाव : "}</strong>
            {[formData.stdName, formData.stdFather, formData.stdSurname].filter(Boolean).join(' ') || '-'}
          </p>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', margin: '2px 0' }}>
            <div style={{ flex: '1 1 50%', minWidth: 0, overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Mother's name : " : "आईचे नाव : "}</strong>
              {formData.stdMother || '-'}
            </div>
            <div style={{ flex: '1 1 50%', minWidth: 0, overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Caste and Religion : " : "जात व धर्म : "}</strong>
              {[formData.religion, formData.caste].filter(Boolean).join(', ') || '-'}
            </div>
          </div>

          <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
            <strong>{language === "English" ? "Date of Birth : " : "जन्मतारीख (अंकी व अक्षरी) : "}</strong>
            {formatDOB(formData.dob)} {formData.dobInWords ? `(${formData.dobInWords})` : ''}
          </p>

          <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
            <strong>{language === "English" ? "Birth Place : " : "जन्मस्थळ : "}</strong>
            {formData.birthPlace || '-'}
          </p>

          <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
            <strong>{language === "English" ? "Reason : " : "कारण : "}</strong>
            {formData.reason || '-'}
          </p>
        </div>

        {/* Declaration Paragraph */}
        <p style={{ padding: '0 15px', margin: '4px 0 0 0', fontSize: '13.5px', lineHeight: '1.4', textAlign: 'justify', position: 'relative', zIndex: 1 }}>
          {language === "English"
            ? `This student belongs to our ${institutionWordEnglish} and all the information given above is correct. According to our information, ${formData.gender === 'male' ? 'his' : 'her'} behavior is satisfactory.`
            : `वरील विद्यार्थी आमच्या ${institutionWordMarathi} शिकत आहे आणि वर दिलेली सर्व माहिती योग्य आहे. आमच्या माहितीप्रमाणे ${formData.gender === 'male' ? 'त्याचे' : 'तिचे'} वर्तन समाधानकारक आहे.`}
        </p>

        {renderCertificateFooter(false)}
      </div>
    );
  };

  const renderContent3 = () => {
    if (!schoolData || !formData) return null;

    return (
      <div className="bonafide-certificate-container" style={certificateContainerStyle}>
        {renderCertificateLogos(false)}

        {/* Header Information */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', minHeight: '0.82in', justifyContent: 'center', padding: '0 88px', position: 'relative', zIndex: 1 }}>
          {schoolData.sansthaName && (
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 'bold',
                overflowWrap: 'break-word',
                wordBreak: 'break-word',
                textTransform: 'uppercase',
                margin: '0',
                lineHeight: '1.2'
              }}
            >
              {schoolData.sansthaName}
            </div>
          )}
          <div
            style={{
              fontSize: '19.5px',
              fontWeight: 'bold',
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
              color: '#03365e',
              margin: '2px 0',
              lineHeight: '1.18'
            }}
          >
            {schoolData.schoolName}
          </div>
          <div style={{ fontSize: '13px', color: '#111', lineHeight: '1.25' }}>
            <p style={{ margin: "1px 0" }}>
              <b>{language === "English" ? "Taluka : " : "तालुका : "}</b>
              {schoolData.taluka || '-'},&nbsp;
              <b>{language === "English" ? "District : " : "जिल्हा : "}</b>
              {schoolData.jilha || '-'}
            </p>
            <p style={{ margin: "1px 0" }}>
              <b>{language === "English" ? "UDISE No : " : "UDISE क्र : "}</b>
              {schoolData.udiseNumber || '-'},&nbsp;
              <b>{language === "English" ? "Board : " : "बोर्ड : "}</b>
              {schoolData.boardName || '-'}
            </p>
            {(schoolData.sanlagnataKramank || schoolData.manyataKramank) && (
              <p style={{ margin: "1px 0" }}>
                {schoolData.sanlagnataKramank && (
                  <span>
                    <b>{language === "English" ? "Affiliation No : " : "संलग्नता क्र : "}</b>
                    {schoolData.sanlagnataKramank}&nbsp;&nbsp;
                  </span>
                )}
                {schoolData.manyataKramank && (
                  <span>
                    <b>{language === "English" ? "Recognition No : " : "मान्यता क्र : "}</b>
                    {schoolData.manyataKramank}
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {renderCertificateTitleBar()}

        {/* O.W. No. and Date Row (below the line) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '0 15px', fontSize: '14.5px', margin: '2px 0', position: 'relative', zIndex: 1 }}>
          <div>
            {formData.showOwtId === true && (
              <span>
                <b>{language === "English" ? "O.W. No. : " : "जावक क्र. : "}</b>
                {formData.owtId || '-'}
              </span>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <b>{language === "English" ? "Date : " : "दिनांक : "}</b>
            {formData.date && moment(formData.date).isValid() ? moment(formData.date).format('DD-MM-YYYY') : moment().format('DD-MM-YYYY')}
          </div>
        </div>

        {renderTrialWatermark()}

        {/* Reference Numbers, Photo & Student Details Wrapper */}
        <div style={{ position: 'relative', minHeight: formData.stdPhoto ? '92px' : undefined, zIndex: 1 }}>
          {formData.stdPhoto && (
            <div style={{ position: 'absolute', top: 0, right: '15px', border: '1px solid #333', padding: '2px', backgroundColor: '#fff', zIndex: 2 }}>
              <img
                src={formData.stdPhoto}
                alt="Student Photo"
                style={{ width: "70px", height: "80px", objectFit: "cover", display: 'block' }}
              />
            </div>
          )}

          {/* Reference Numbers Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 15px', paddingRight: formData.stdPhoto ? '95px' : '15px', fontSize: '14.5px', margin: '2px 0' }}>
            <div style={{ minWidth: 0, overflowWrap: 'break-word' }}>
              <p style={{ margin: '1.5px 0' }}>
                <b>{language === "English" ? "GR. No. : " : "रजिस्टर क्र : "}</b>
                {formData.registerno || '-'}
              </p>
              <p style={{ margin: '1.5px 0' }}>
                <b>{language === "English" ? "Class : " : "वर्ग : "}</b>
                {formData.class || '-'}&nbsp;&nbsp;
                <b>{language === "English" ? "Division : " : "तुकडी : "}</b>
                {formData.division || '-'}
              </p>
            </div>
          </div>

          {/* Certification Heading */}
          <div style={{ textAlign: 'center', margin: '2px 0', padding: formData.stdPhoto ? '0 95px' : '0 15px', fontSize: '15px', fontWeight: '600' }}>
            {language === "English" ? "It is certified that" : "प्रमाणित करण्यात येते की"}
          </div>

          {/* Student Details */}
          <div style={{ padding: '0 15px', paddingRight: formData.stdPhoto ? '95px' : '15px', fontSize: '14.5px', lineHeight: '1.42' }}>
            <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Full name of student : " : "विद्यार्थ्याचे पूर्ण नाव : "}</strong>
              {[formData.stdName, formData.stdFather, formData.stdSurname].filter(Boolean).join(' ') || '-'}
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', margin: '2px 0' }}>
              <div style={{ flex: '1 1 50%', minWidth: 0, overflowWrap: 'break-word' }}>
                <strong>{language === "English" ? "Mother's name : " : "आईचे नाव : "}</strong>
                {formData.stdMother || '-'}
              </div>
              <div style={{ flex: '1 1 50%', minWidth: 0, overflowWrap: 'break-word' }}>
                <strong>{language === "English" ? "Caste and Religion : " : "जात व धर्म : "}</strong>
                {[formData.religion, formData.caste].filter(Boolean).join(', ') || '-'}
              </div>
            </div>

            <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Date of Birth : " : "जन्मतारीख (अंकी व अक्षरी) : "}</strong>
              {formatDOB(formData.dob)} {formData.dobInWords ? `(${formData.dobInWords})` : ''}
            </p>

            <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Birth Place : " : "जन्मस्थळ : "}</strong>
              {formData.birthPlace || '-'}
            </p>

            <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Reason : " : "कारण : "}</strong>
              {formData.reason || '-'}
            </p>
          </div>
        </div>

        {/* Declaration Paragraph */}
        <p style={{ padding: '0 15px', margin: '4px 0 0 0', fontSize: '13.5px', lineHeight: '1.4', textAlign: 'justify', position: 'relative', zIndex: 1 }}>
          {language === "English"
            ? `This student belongs to our ${institutionWordEnglish} and all the information given above is correct. According to our information, ${formData.gender === 'male' ? 'his' : 'her'} behavior is satisfactory.`
            : `वरील विद्यार्थी आमच्या ${institutionWordMarathi} शिकत आहे आणि वर दिलेली सर्व माहिती योग्य आहे. आमच्या माहितीप्रमाणे ${formData.gender === 'male' ? 'त्याचे' : 'तिचे'} वर्तन समाधानकारक आहे.`}
        </p>

        {renderCertificateFooter(false)}
      </div>
    );
  };

  const renderContent4 = () => {
    if (!schoolData || !formData) return null;

    return (
      <div className="bonafide-certificate-container" style={certificateContainerStyle}>
        {renderCertificateLogos(true)}

        {/* Header Information */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', minHeight: '0.80in', justifyContent: 'center', padding: '0 88px', position: 'relative', zIndex: 1 }}>
          {schoolData.sansthaName && (
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 'bold',
                overflowWrap: 'break-word',
                wordBreak: 'break-word',
                textTransform: 'uppercase',
                margin: '0',
                lineHeight: '1.2'
              }}
            >
              {schoolData.sansthaName}
            </div>
          )}
          <div
            style={{
              fontSize: '19px',
              fontWeight: 'bold',
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
              color: '#03365e',
              margin: '2px 0',
              lineHeight: '1.18'
            }}
          >
            {schoolData.schoolName}
          </div>
          <div style={{ fontSize: '13px', color: '#111', lineHeight: '1.25' }}>
            <p style={{ margin: "1px 0" }}>
              <b>{language === "English" ? "Taluka : " : "तालुका : "}</b>
              {schoolData.taluka || '-'},&nbsp;
              <b>{language === "English" ? "District : " : "जिल्हा : "}</b>
              {schoolData.jilha || '-'}
            </p>
            <p style={{ margin: "1px 0" }}>
              <b>{language === "English" ? "UDISE No : " : "UDISE क्र : "}</b>
              {schoolData.udiseNumber || '-'},&nbsp;
              <b>{language === "English" ? "Board : " : "बोर्ड : "}</b>
              {schoolData.boardName || '-'}
            </p>
          </div>
        </div>

        {renderCertificateTitleBar()}

        {/* O.W. No. and Date Row (below the line) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '0 15px', fontSize: '14.5px', margin: '2px 0', position: 'relative', zIndex: 1 }}>
          <div>
            {formData.showOwtId === true && (
              <span>
                <b>{language === "English" ? "O.W. No. : " : "जावक क्र. : "}</b>
                {formData.owtId || '-'}
              </span>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <b>{language === "English" ? "Date : " : "दिनांक : "}</b>
            {formData.date && moment(formData.date).isValid() ? moment(formData.date).format('DD-MM-YYYY') : moment().format('DD-MM-YYYY')}
          </div>
        </div>

        {renderTrialWatermark()}

        {/* Metadata, Photo & Student Details Wrapper */}
        <div style={{ position: 'relative', minHeight: formData.stdPhoto ? '92px' : undefined, zIndex: 1 }}>
          {formData.stdPhoto && (
            <div style={{ position: 'absolute', top: 0, right: '15px', border: '1px solid #333', padding: '2px', backgroundColor: '#fff', zIndex: 2 }}>
              <img
                src={formData.stdPhoto}
                alt="Student Photo"
                style={{ width: "70px", height: "80px", objectFit: "contain", display: 'block' }}
              />
            </div>
          )}

          {/* Metadata Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 15px', paddingRight: formData.stdPhoto ? '95px' : '15px', fontSize: '14.5px', margin: '2px 0' }}>
            <div style={{ minWidth: 0, overflowWrap: 'break-word' }}>
              <p style={{ margin: '1.5px 0' }}>
                <b>{language === "English" ? "GR. No. : " : "रजिस्टर क्र : "}</b>
                {formData.registerno || '-'}
              </p>
              <p style={{ margin: '1.5px 0' }}>
                <b>{language === "English" ? "Class : " : "वर्ग : "}</b>
                {formData.class || '-'}&nbsp;&nbsp;
                <b>{language === "English" ? "Division : " : "तुकडी : "}</b>
                {formData.division || '-'}
              </p>
            </div>
          </div>

          {/* Certification Heading */}
          <div style={{ textAlign: 'center', margin: '2px 0', padding: formData.stdPhoto ? '0 95px' : '0 15px', fontSize: '15px', fontWeight: '600' }}>
            {language === "English" ? "This is certified that" : "प्रमाणित करण्यात येते की"}
          </div>

          {/* Student Details */}
          <div style={{ padding: '0 15px', paddingRight: formData.stdPhoto ? '95px' : '15px', fontSize: '14px', lineHeight: '1.38' }}>
            <p style={{ margin: '1.5px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Full name of student : " : "विद्यार्थ्याचे पूर्ण नाव : "}</strong>
              {[formData.stdName, formData.stdFather, formData.stdSurname].filter(Boolean).join(' ') || '-'}
            </p>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', margin: '1.5px 0' }}>
              <div style={{ flex: '1 1 52%', minWidth: 0, overflowWrap: 'break-word' }}>
                <strong>{language === "English" ? "Mother's name : " : "आईचे नाव : "}</strong>
                {formData.stdMother || '-'}
              </div>
              <div style={{ flex: '1 1 48%', minWidth: 0, overflowWrap: 'break-word' }}>
                <strong>{language === "English" ? "Caste : " : "जात : "}</strong>
                {formData.caste || '-'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', margin: '1.5px 0' }}>
              <div style={{ flex: '1 1 52%', minWidth: 0, overflowWrap: 'break-word' }}>
                <strong>{language === "English" ? "Aadhar No : " : "आधार क्र : "}</strong>
                {formData.stdAdharNo || '-'}
              </div>
              <div style={{ flex: '1 1 48%', minWidth: 0, overflowWrap: 'break-word' }}>
                <strong>{language === "English" ? "Pen No : " : "पेन आयडी : "}</strong>
                {formData.panId || '-'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', margin: '1.5px 0' }}>
              <div style={{ flex: '1 1 52%', minWidth: 0, overflowWrap: 'break-word' }}>
                <strong>{language === "English" ? "Apaar Id : " : "अपार आयडी : "}</strong>
                {formData.aparId || '-'}
              </div>
              <div style={{ flex: '1 1 48%', minWidth: 0, overflowWrap: 'break-word' }}>
                <strong>{language === "English" ? "Saral Id : " : "सरल आयडी : "}</strong>
                {formData.studentId || '-'}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', margin: '1.5px 0' }}>
              <div style={{ flex: '1 1 52%', minWidth: 0, overflowWrap: 'break-word' }}>
                <strong>{language === "English" ? "Academic Year : " : "शैक्षणिक वर्ष : "}</strong>
                {formData.educationalYear || '-'}
              </div>
              <div style={{ flex: '1 1 48%', minWidth: 0, overflowWrap: 'break-word' }}>
                <strong>{language === "English" ? "Birth Place : " : "जन्मस्थळ : "}</strong>
                {formData.birthPlace || '-'}
              </div>
            </div>

            <p style={{ margin: '1.5px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Date of Birth : " : "जन्मतारीख (अंकी व अक्षरी) : "}</strong>
              {formatDOB(formData.dob)} {formData.dobInWords ? `(${formData.dobInWords})` : ''}
            </p>

            <p style={{ margin: '1.5px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Reason : " : "कारण : "}</strong>
              {formData.reason || '-'}
            </p>
          </div>
        </div>

        {/* Declaration Paragraph */}
        <p style={{ padding: '0 15px', margin: '3px 0 0 0', fontSize: '13.5px', lineHeight: '1.38', textAlign: 'justify', position: 'relative', zIndex: 1 }}>
          {language === "English"
            ? `This student belongs to our ${institutionWordEnglish} and all the information given above is correct.`
            : `वरील विद्यार्थी आमच्या ${institutionWordMarathi} शिकत आहे आणि वर दिलेली सर्व माहिती योग्य आहे.`}
        </p>

        {renderCertificateFooter(true)}
      </div>
    );
  };

  const renderContent5 = () => {
    if (!schoolData || !formData) return null;

    return (
      <div className="bonafide-certificate-container" style={certificateContainerStyle}>
        {renderCertificateLogos(true)}

        {/* Header Information */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', minHeight: '0.82in', justifyContent: 'center', padding: '0 88px', position: 'relative', zIndex: 1 }}>
          {schoolData.sansthaName && (
            <div
              style={{
                fontSize: '12.5px',
                fontWeight: 'bold',
                overflowWrap: 'break-word',
                wordBreak: 'break-word',
                textTransform: 'uppercase',
                margin: '0',
                lineHeight: '1.2'
              }}
            >
              {schoolData.sansthaName}
            </div>
          )}
          <div
            style={{
              fontSize: '19.5px',
              fontWeight: 'bold',
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
              color: '#03365e',
              margin: '2px 0',
              lineHeight: '1.18'
            }}
          >
            {schoolData.schoolName}
          </div>
          <div style={{ fontSize: '13px', color: '#111', lineHeight: '1.25' }}>
            <p style={{ margin: "1px 0" }}>
              <b>{language === "English" ? "Taluka : " : "तालुका : "}</b>{schoolData.taluka || '-'},&nbsp;
              <b>{language === "English" ? "District : " : "जिल्हा : "}</b>{schoolData.jilha || '-'}
              {schoolData.pincode && <span>, <b>{language === "English" ? "Pin Code : " : "पिनकोड : "}</b>{schoolData.pincode}</span>}
            </p>
            {schoolData.sanlagnataKramank && (
              <p style={{ margin: "1px 0" }}>
                <b>{language === "English" ? "Affiliated by : " : "संलग्नता : "}</b>{schoolData.sanlagnataKramank}
              </p>
            )}
            {schoolData.udiseNumber && (
              <p style={{ margin: "1px 0" }}>
                <b>{language === "English" ? "College Code No : " : "कॉलेज कोड क्र. : "}</b>{schoolData.udiseNumber}
              </p>
            )}
          </div>
        </div>

        {renderCertificateTitleBar()}

        {/* O.W. No. / Sr. No. and Date Row (below the line) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', padding: '0 15px', fontSize: '14.5px', margin: '2px 0', position: 'relative', zIndex: 1 }}>
          <div>
            {formData.showOwtId === true ? (
              <span>
                <b>{language === "English" ? "O.W. No. : " : "जावक क्र. : "}</b>
                {formData.owtId || '-'}
              </span>
            ) : (
              <span>
                <b>{language === "English" ? "Sr. No. : " : "अनु. क्र. : "}</b>
                {formData.serialNo || '-'}
              </span>
            )}
          </div>
          <div style={{ textAlign: 'right' }}>
            <b>{language === "English" ? "Date : " : "दिनांक : "}</b>
            {formData.date && moment(formData.date).isValid() ? moment(formData.date).format('DD-MM-YYYY') : moment().format('DD-MM-YYYY')}
          </div>
        </div>

        {renderTrialWatermark()}

        {/* Metadata, Photo Box & Student Details Wrapper */}
        <div style={{ position: 'relative', minHeight: '95px', zIndex: 1 }}>
          <div
            style={{
              position: "absolute",
              top: 0,
              right: "15px",
              border: "1px solid #333",
              width: "75px",
              height: "85px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: "#f9f9f9",
              zIndex: 2
            }}
          >
            {formData.stdPhoto ? (
              <img
                src={formData.stdPhoto}
                alt="Student Photo"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <span style={{ fontSize: "10px", color: "gray" }}>Photo</span>
            )}
          </div>

          {/* Metadata Row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 100px 0 15px', fontSize: '14.5px', margin: '2px 0' }}>
            <div style={{ minWidth: 0, overflowWrap: 'break-word' }}>
              <p style={{ margin: '1.5px 0' }}>
                <b>{language === "English" ? "GR. No. : " : "रजिस्टर क्र : "}</b>
                {formData.registerno || '-'}
              </p>
              <p style={{ margin: '1.5px 0' }}>
                <b>{language === "English" ? "Class : " : "वर्ग : "}</b>
                {formData.class || '-'}
              </p>
            </div>
          </div>

          {/* Certification Heading */}
          <div style={{ textAlign: 'center', margin: '2px 0', padding: '0 100px', fontSize: '15px', fontWeight: '600' }}>
            {language === "English" ? "This is certified that" : "प्रमाणित करण्यात येते की"}
          </div>

          {/* Student Details */}
          <div style={{ padding: '0 100px 0 15px', fontSize: '14.5px', lineHeight: '1.42' }}>
            <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Full name of student : " : "विद्यार्थ्याचे पूर्ण नाव : "}</strong>
              {[formData.stdName, formData.stdFather, formData.stdSurname].filter(Boolean).join(' ') || '-'}
            </p>

            <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "PRN No : " : "PRN क्र : "}</strong>
              {formData.panId || '-'}
            </p>

            <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Academic Year : " : "शैक्षणिक वर्ष : "}</strong>
              {formData.educationalYear || '-'}
            </p>

            <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Date of Birth : " : "जन्मतारीख (अंकी व अक्षरी) : "}</strong>
              {formatDOB(formData.dob)} {formData.dobInWords ? `(${formData.dobInWords})` : ''}
            </p>

            <p style={{ margin: '2px 0', overflowWrap: 'break-word' }}>
              <strong>{language === "English" ? "Caste and Religion : " : "जात व धर्म : "}</strong>
              {[formData.religion, formData.caste].filter(Boolean).join(', ') || '-'}
            </p>
          </div>
        </div>

        {/* Declaration Paragraph */}
        <p style={{ padding: '0 15px', margin: '4px 0 0 0', fontSize: '14px', lineHeight: '1.42', textAlign: 'justify', position: 'relative', zIndex: 1 }}>
          {language === "English"
            ? `This student belongs to our ${institutionWordEnglish} and all the information given above is correct.`
            : `वरील विद्यार्थी आमच्या ${institutionWordMarathi} शिकत आहे आणि वर दिलेली सर्व माहिती योग्य आहे.`}
        </p>

        {renderCertificateFooter(false)}
      </div>
    );
  };

  const themes = [renderContent, renderContent2, renderContent3, renderContent4, renderContent5]; // Array of theme render functions
  // const themes = [renderContent, renderContent3]; // Array of theme render functions

  useEffect(() => {
    const savedThemeIndex = localStorage.getItem('defaultThemeIndex');
    const savedIsDefault = localStorage.getItem('isDefaultTheme') === 'true';

    if (savedThemeIndex) {
      setCurrentThemeIndex(Number(savedThemeIndex));
    }
    setIsDefaultTheme(savedIsDefault);
  }, []);

  const handleDefaultThemeChange = (event) => {
    const checked = event.target.checked;
    setIsDefaultTheme(checked);
    localStorage.setItem('isDefaultTheme', checked);
    if (checked) {
      localStorage.setItem('defaultThemeIndex', currentThemeIndex);
    } else {
      localStorage.removeItem('defaultThemeIndex');
    }
  };


  const checkForDuplicates = async (serialNo) => {
    const baseUrl = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/schoolRegister/${udiseNumber}`;
    const existingSerialNoUrl = `${baseUrl}/BonafideStd/${serialNo}.json`;

    try {
      const response = await fetch(existingSerialNoUrl);
      if (!response.ok) {
        setDuplicate(false);
        return;
      }

      const serialNoData = await response.json();
      if (!serialNoData) {
        setDuplicate(false);
        return;
      }

      const multipleEntries = Object.keys(serialNoData).length > 1 ||
        Object.values(serialNoData).some(value => Array.isArray(value));

      setDuplicate(multipleEntries);
    } catch (error) {
      console.error('Error checking for duplicates:', error);
      setDuplicate(false);
    }
  };

  useEffect(() => {
    if (formData.serialNo) {
      checkForDuplicates(formData.serialNo);
    } else {
      setDuplicate(false);
    }
  }, [formData.serialNo]);

  // Modified getNextDocumentNumber function
  const getNextDocumentNumber = async (serialNo) => {
    const udiseNumber = localStorage.getItem("udiseNumber");
    const baseUrl = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/schoolRegister/${udiseNumber}`;
    const lastDocUrl = `${baseUrl}/lastBonafideDocumentNo.json`;

    try {
      // Fetch current document number
      const response = await fetch(lastDocUrl);
      if (!response.ok) {
        throw new Error('Failed to fetch current document number');
      }

      const currentNumber = await response.json() || 0;
      const nextNumber = currentNumber + 1;

      // Update the last document number in Firebase
      await fetch(lastDocUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(nextNumber),
      });

      // Format the document number
      const year = new Date().getFullYear();
      const formattedNumber = `BONAFIDE/${year}/${String(nextNumber).padStart(5, '0')}`;

      // Get formatted date
      const formattedDate = moment(formData.date).format('DD-MM-YYYY');

      // Check if the serialNo already exists
      const existingSerialNoUrl = `${baseUrl}/BonafideStd/${formData.serialNo}.json`;
      const existingSerialNoResponse = await fetch(existingSerialNoUrl);

      if (existingSerialNoResponse.ok) {
        const existingSerialNoData = await existingSerialNoResponse.json();

        // Handle multiple certificates on the same day
        if (existingSerialNoData && existingSerialNoData[formattedDate]) {
          // If this date already has entries, we need to store as an array
          let dateEntries;

          if (Array.isArray(existingSerialNoData[formattedDate])) {
            // If it's already an array, add to it
            dateEntries = [...existingSerialNoData[formattedDate], formattedNumber];
          } else {
            // If it's a single value, convert to array with both values
            dateEntries = [existingSerialNoData[formattedDate], formattedNumber];
          }

          const newDate = {};
          newDate[formattedDate] = dateEntries;

          await fetch(existingSerialNoUrl, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(newDate),
          });
        } else {
          // If this date doesn't exist yet, add it as a single value
          const newDate = {};
          newDate[formattedDate] = formattedNumber;

          await fetch(existingSerialNoUrl, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(newDate),
          });
        }
        const updatedSerialNoResponse = await fetch(existingSerialNoUrl);
        if (updatedSerialNoResponse.ok) {
          const updatedData = await updatedSerialNoResponse.json();
          const hasDuplicates = Object.keys(updatedData).length > 1 ||
            Object.values(updatedData).some(value => Array.isArray(value));
          setDuplicate(hasDuplicates);
        }
      } else {
        setDuplicate(false);

        const newSerialNo = {};
        newSerialNo[formattedDate] = formattedNumber;

        await fetch(existingSerialNoUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(newSerialNo),
        });
      }

      return formattedNumber;
    } catch (error) {
      console.error('Error managing document number:', error);
      return null;
    }
  };



  const printCertificate = async () => {
    try {
      if (!isStudentActive) {
        setAlertMessage('Cannot print certificate for inactive students.');
        return;
      }

      // Ensure form data is valid
      if (!formData.registerno || !formData.stdName) {
        setAlertMessage('Please fill in all required fields before printing.');
        return;
      }

      // Get the next document number
      const newDocNumber = await getNextDocumentNumber();
      if (!newDocNumber) {
        setAlertMessage('Error generating document number.');
        return;
      }


      const lastDocUrl = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/schoolRegister/${udiseNumber}/lastBonafideDocumentNo.json`;
      const lastDocResponse = await fetch(lastDocUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(parseInt(newDocNumber.split('/')[2], 10)), // Extract the numeric part of the document number
      });

      if (!lastDocResponse.ok) {
        throw new Error('Failed to update lastBonafideDocumentNo in Firebase.');
      }


      // New logic for handling outward ID
      const outwardIdBaseUrl = `${process.env.REACT_APP_FIREBASE_DATABASE_URL}/schoolRegister/${udiseNumber}/outwardIds`;
      const outwardIdResponse = await fetch(outwardIdBaseUrl + '.json');
      const outwardIdData = await outwardIdResponse.json() || {};
      // Get the current outward ID or initialize it
      const currentOutwardId = outwardIdData.current || 0;
      const nextOutwardId = currentOutwardId + 1;
      // Prepare the data to store
      const outwardIdEntry = {
        serialNo: formData.serialNo,
        reason: formData.reason,
        documentNumber: newDocNumber,
        date: moment().format('DD-MM-YYYY'), // Use current date
      };
      // Store the new outward ID and its details
      await fetch(outwardIdBaseUrl + `/${nextOutwardId}.json`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(outwardIdEntry),
      });
      // Update the current outward ID in the database
      await fetch(outwardIdBaseUrl + '/current.json', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(nextOutwardId),
      });




      // Print the certificate
      const printContent = document.getElementById("print-content");
      const originalContent = document.body.innerHTML;

      // Clone content to cleanly format for centered A4 printing without distorted offsets
      const clone = printContent.cloneNode(true);
      clone.style.padding = "0";
      clone.style.margin = "0";
      clone.style.transform = "none";
      clone.style.width = "100%";
      clone.style.display = "block";

      const certDiv = clone.querySelector(".bonafide-certificate-container") || clone.firstElementChild;
      if (certDiv) {
        certDiv.style.position = "relative";
        certDiv.style.top = "0";
        certDiv.style.left = "auto";
        certDiv.style.right = "auto";
        certDiv.style.margin = "0.5in auto 0 auto";
        certDiv.style.width = "7.6in";
        certDiv.style.minHeight = "5.35in";
        certDiv.style.height = "auto";
        certDiv.style.display = "flex";
        certDiv.style.flexDirection = "column";
        certDiv.style.boxSizing = "border-box";
      }

      const printStyle = `<style>
        @page {
          size: A4 portrait;
          margin: 0;
        }
        @media print {
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
            background: #fff !important;
          }
          #print-content {
            margin: 0 !important;
            padding: 0 !important;
            transform: none !important;
            width: 100% !important;
            display: block !important;
          }
          .bonafide-certificate-container {
            position: relative !important;
            top: 0 !important;
            left: auto !important;
            right: auto !important;
            margin: 0.5in auto 0 auto !important;
            width: 7.6in !important;
            min-height: 5.35in !important;
            height: auto !important;
            display: flex !important;
            flex-direction: column !important;
            box-sizing: border-box !important;
          }
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            color-adjust: exact !important;
          }
        }
      </style>`;

      document.body.innerHTML = printStyle + clone.outerHTML; // Replace body with clean print content

      window.print();

      document.body.innerHTML = originalContent; // Restore the original content
      window.location.reload();

      setAlertMessage('Bonafide certificate printed and saved successfully!');
    } catch (error) {
      console.error('Error in printCertificate:', error);
      setAlertMessage('An error occurred while printing and saving the certificate.');
    }
  };

  return (
    <>
      <AlertMessage message={alertMessage} show={showAlert} />
      <div
        className="main-content-of-page bonafide-certificate-actions"
        style={{
          display: "flex",
          justifyContent: "flex-end",
          padding: "1em",
          marginBottom: "20px"
        }}
      >

        <div className="bonafide-certificate-toolbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '400px', textAlign: 'left', left: '11%', position: 'absolute', }}>
          <button
            onClick={printCertificate}
            style={{
              position: "relative",
              top: 0,
              left: '10px',
              cursor: isStudentActive ? "pointer" : "not-allowed",
              opacity: isStudentActive ? 1 : 0.5,
            }} disabled={!isStudentActive}
          >
            Print
          </button>


          <div style={{ marginTop: '15px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {themes.map((_, index) => (
                <button
                  key={index}
                  className="theme-button"
                  onClick={() => {
                    setCurrentThemeIndex(index);
                    setIsDefaultTheme(false);
                  }}
                  style={{
                    backgroundColor: currentThemeIndex === index ? '#03365e' : '#cccccc',
                    color: currentThemeIndex === index ? 'white' : 'black',
                  }}
                >
                  {index + 1}
                </button>
              ))}
            </div>

            <label style={{ display: 'flex', alignItems: 'center', width: '100%', marginTop: '10px' }}>
              <span style={{ width: '9%' }}>
                <input
                  type="checkbox"
                  checked={isDefaultTheme}
                  onChange={handleDefaultThemeChange}
                  style={{ width: '100%' }}
                />
              </span>

              <span style={{ width: '91%', color: 'gray' }}>
                Set as default theme
              </span>
            </label>
          </div>

          <style jsx>{`
  .theme-button {
    padding: 0px 7px;
    border: none;
    border-radius: 50%;
    cursor: pointer;
    font-size: 14px;
    transition: background-color 0.3s;
  }

  .theme-button:hover {
    opacity: 0.9;
  }
`}</style>
        </div>
        <div id="print-content" style={{ marginBottom: '280px' }}>
          {loading ? <p>Loading...</p> : themes[currentThemeIndex]()}
        </div>
      </div>

    </>
  );

}

export default Bonadoc;
