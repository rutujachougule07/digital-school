import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ChevronLeft,
  Description,
  Person,
  PhotoCamera,
  Save,
  School,
} from "@mui/icons-material";
import { getClassDivData } from "../Attendance/attendanceService";
import {
  completeHpcMySurroundings,
  createInitialHpcProfileRecord,
  fetchHpcSettingsAndStudents,
  getHpcRecord,
  getHpcStageById,
  getHpcMySurroundings,
  saveHpcMySurroundings,
} from "./hpcService";
import "./HpcDashboard.css";
import HpcClass1PageNav from "./HpcClass1PageNav";

const getStudentKey = (student) =>
  String(
    student.id ||
      student.registerNo ||
      student.srNo ||
      student.serialNo ||
      student.rollNo ||
      ""
  );

const getStudentName = (student) =>
  [student.stdName, student.stdFather, student.stdSurname]
    .filter(Boolean)
    .join(" ")
    .trim() ||
  student.fullName ||
  student.name ||
  student.studentName ||
  "Unnamed student";

const getRollNumber = (student) =>
  student.rollNo || student.registerNo || student.srNo || student.serialNo || "-";

const INTEREST_OPTIONS = [
  { id: "reading", label: "Reading", marathi: "वाचन" },
  { id: "dancing", label: "Dancing", marathi: "नृत्य" },
  { id: "singing", label: "Singing", marathi: "गायन" },
  { id: "musicalInstrument", label: "Playing Musical Instruments", marathi: "वादन" },
  { id: "childWork", label: "बालकाम", marathi: "बालकाम" },
  { id: "yoga", label: "Yoga Practice", marathi: "योगाभ्यास" },
  { id: "art", label: "Art", marathi: "कला" },
  { id: "handicraft", label: "Handicraft", marathi: "हस्तकला" },
  { id: "cooking", label: "Cooking", marathi: "पाककला" },
  { id: "creativeWriting", label: "Creative Writing", marathi: "सर्जनशील लेखन" },
  { id: "other", label: "Other", marathi: "इतर" },
];

const HpcMySurroundings = ({ user }) => {
  const navigate = useNavigate();
  const { stageId, classNumber, studentKey } = useParams();
  const [searchParams] = useSearchParams();
  const language = localStorage.getItem("language") || "English";
  const udiseNumber = localStorage.getItem("udiseNumber");
  const academicYear =
    searchParams.get("academicYear") ||
    localStorage.getItem("academicYear") ||
    "";
  const stage = getHpcStageById(stageId);
  const classData = useMemo(() => getClassDivData(), []);
  const [student, setStudent] = useState(null);
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [savedMessage, setSavedMessage] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [form, setForm] = useState({
    age: "",
    homeAddress: "",
    myPhoto: "",
    familyDescription: "",
    dream: "",
    friends: ["", "", "", "", ""],
    favouriteColour: "",
    favouriteFood: "",
    favouriteAnimal: "",
    favouriteFlower: "",
    favouriteGame: "",
    favouriteSubject: "",
    interests: [],
    specialSkills: "",
  });

  const isAdmin =
    user?.status === "DKglzhgYFYTDT141414HGCkkgfs22117785YFUTFybnujghhgtghghYFYVNOmC234567Omgkysfgvghyfjhyfvv56764" ||
    user?.status === "admin" ||
    user?.role === "admin" ||
    user?.selectedPages?.includes("/hpc-dashboard");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setErrorMessage("");
      try {
        const { students, defaultSettings } =
          await fetchHpcSettingsAndStudents();
        if (cancelled) return;
        const selectedYear = academicYear || defaultSettings.defaultYear || "";
        const decodedKey = decodeURIComponent(studentKey);
        const matchedStudent =
          students.find((item) => getStudentKey(item) === decodedKey) || null;
        const savedRecord =
          getHpcRecord(udiseNumber, selectedYear, classNumber, decodedKey);
        const savedForm = getHpcMySurroundings(savedRecord);
        setStudent(matchedStudent);
        setRecord(savedRecord);
        setPhotoPreview(savedForm?.myPhoto || matchedStudent?.stdPhoto || "");
        setForm((current) => ({
          ...current,
          age:
            savedForm?.age ||
            calculateAge(matchedStudent?.dob || matchedStudent?.dateOfBirth),
          homeAddress:
            savedForm?.homeAddress ||
            [
              matchedStudent?.address,
              matchedStudent?.taluka,
              matchedStudent?.district,
              matchedStudent?.state,
            ].filter(Boolean).join(", "),
          myPhoto:
            savedForm?.myPhoto || matchedStudent?.stdPhoto || "",
          friends:
            Array.isArray(savedForm?.friends)
              ? [...savedForm.friends, "", "", "", "", ""].slice(0, 5)
              : ["", "", "", "", ""],
          ...(savedForm || {}),
          friends:
            Array.isArray(savedForm?.friends)
              ? [...savedForm.friends, "", "", "", "", ""].slice(0, 5)
              : ["", "", "", "", ""],
          interests: Array.isArray(savedForm?.interests)
            ? savedForm.interests
            : [],
        }));
      } catch (error) {
        console.error("Unable to load Myself and My Surroundings:", error);
        if (!cancelled) {
          setErrorMessage(
            language === "English"
              ? "Myself and My Surroundings could not be loaded."
              : "मी व माझा परिसर माहिती लोड करता आली नाही."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [academicYear, classNumber, language, studentKey, udiseNumber]);

  if (!isAdmin) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-empty-state" role="alert">
          <h1>{language === "English" ? "HPC access unavailable" : "HPC प्रवेश उपलब्ध नाही"}</h1>
        </section>
      </main>
    );
  }

  const studentName = student ? getStudentName(student) : "";
  const rollNumber = getRollNumber(student || {});
  const className =
    student?.currentClass ||
    classData.classes.find(
      (item) => String(item).match(/\d+/)?.[0] === String(classNumber)
    ) ||
    `Class ${classNumber}`;
  const division = student?.division || "-";

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setSavedMessage("");
    setErrorMessage("");
  };

  const updateFriend = (index, value) => {
    setForm((current) => ({
      ...current,
      friends: current.friends.map((friend, friendIndex) =>
        friendIndex === index ? value : friend
      ),
    }));
    setSavedMessage("");
  };

  const toggleInterest = (interestId) => {
    setForm((current) => ({
      ...current,
      interests: current.interests.includes(interestId)
        ? current.interests.filter((id) => id !== interestId)
        : [...current.interests, interestId],
    }));
    setSavedMessage("");
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setErrorMessage(
        language === "English"
          ? "Please select a JPG, PNG or WebP photo."
          : "कृपया JPG, PNG किंवा WebP फोटो निवडा."
      );
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setErrorMessage(
        language === "English"
          ? "Photo size must be 2 MB or less."
          : "फोटोचा आकार २ MB किंवा त्याहून कमी असावा."
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const photo = String(reader.result || "");
      setPhotoPreview(photo);
      setForm((current) => ({ ...current, myPhoto: photo }));
      setErrorMessage("");
      setSavedMessage("");
    };
    reader.readAsDataURL(file);
  };

  const ensureRecord = () => {
    if (record) return record;
    return createInitialHpcProfileRecord({
      udiseNumber,
      student,
      studentKey: decodeURIComponent(studentKey),
      studentName,
      academicYear,
      className,
      division,
      stageId,
    });
  };

  const saveDraft = () => {
    setErrorMessage("");
    setSavedMessage("");
    try {
      const nextRecord = saveHpcMySurroundings(
        udiseNumber,
        ensureRecord(),
        form
      );
      setRecord(nextRecord);
      setSavedMessage(
        language === "English"
          ? "Draft saved successfully."
          : "मसुदा यशस्वीरित्या जतन झाला."
      );
    } catch (error) {
      console.error("Unable to save Myself and My Surroundings draft:", error);
      setErrorMessage(
        language === "English"
          ? "Draft could not be saved."
          : "मसुदा जतन करता आला नाही."
      );
    }
  };

  const saveAndContinue = () => {
    setErrorMessage("");
    setSavedMessage("");
    try {
      completeHpcMySurroundings(
        udiseNumber,
        ensureRecord(),
        form
      );
      setSavedMessage(
        language === "English"
          ? "Myself and My Surroundings saved."
          : "मी व माझा परिसर विभाग जतन झाला."
      );
      navigate(
        `/hpc-profile/${stageId}/${classNumber}/${encodeURIComponent(
          decodeURIComponent(studentKey)
        )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
          studentName
        )}`
      );
    } catch (error) {
      console.error("Unable to complete Myself and My Surroundings:", error);
      setErrorMessage(
        language === "English"
          ? "Information could not be saved."
          : "माहिती जतन करता आली नाही."
      );
    }
  };

  const backToProfile = () => {
    navigate(
      `/hpc-profile/${stageId}/${classNumber}/${encodeURIComponent(
        decodeURIComponent(studentKey)
      )}?academicYear=${encodeURIComponent(academicYear)}&studentName=${encodeURIComponent(
        studentName
      )}`
    );
  };

  if (loading) {
    return (
      <main className="main-content-of-page hpc-dashboard-page">
        <section className="hpc-loading" role="status">
          <Description />
          <span>{language === "English" ? "Loading HPC form..." : "HPC फॉर्म लोड होत आहे..."}</span>
        </section>
      </main>
    );
  }

  return (
    <main className="main-content-of-page hpc-dashboard-page">
      <section className="hpc-selection-toolbar">
        <button type="button" className="hpc-back-button" onClick={backToProfile}>
          <ChevronLeft />
          {language === "English" ? "Back to HPC Profile" : "HPC प्रोफाइलवर परत"}
        </button>
      </section>

      <header className="hpc-form-header hpc-surroundings-header">
        <span className="hpc-kicker">
          {language === "English" ? "PART A (2)" : "भाग अ (२)"}
        </span>
        <h1>मी व माझा परिसर</h1>
        <p>
          {language === "English"
            ? "Myself and My Surroundings"
            : "मी व माझा परिसर"}
        </p>
      </header>

      <section className="hpc-surroundings-profile-strip">
        <div>
          <strong>{studentName || "-"}</strong>
          <span>{language === "English" ? "Student Name" : "विद्यार्थ्याचे नाव"}</span>
        </div>
        <div>
          <strong>{className}</strong>
          <span>{language === "English" ? "Class" : "वर्ग"}</span>
        </div>
        <div>
          <strong>{rollNumber}</strong>
          <span>{language === "English" ? "Roll Number" : "हजेरी क्रमांक"}</span>
        </div>
        <div>
          <strong>{academicYear || "-"}</strong>
          <span>{language === "English" ? "Academic Year" : "शैक्षणिक वर्ष"}</span>
        </div>
      </section>

      {errorMessage && (
        <p className="hpc-error" role="alert">{errorMessage}</p>
      )}
      {savedMessage && (
        <p className="hpc-action-message" role="status">{savedMessage}</p>
      )}

      <form className="hpc-introduction-form" onSubmit={(event) => event.preventDefault()}>
        <section className="hpc-form-section hpc-my-introduction-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "MY INTRODUCTION" : "माझी माहिती"}</span>
              <h2>{language === "English" ? "My Introduction" : "माझा परिचय"}</h2>
            </div>
          </div>
          <div className="hpc-my-introduction-layout">
            <div className="hpc-photo-upload">
              {photoPreview ? (
                <img src={photoPreview} alt={studentName} />
              ) : (
                <span><Person /></span>
              )}
              <label className="hpc-photo-button">
                <PhotoCamera />
                {language === "English" ? "Upload Photo" : "फोटो अपलोड करा"}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} />
              </label>
            </div>
            <div className="hpc-my-introduction-fields">
              <label className="hpc-form-field">
                <span>{language === "English" ? "My Age" : "माझे वय"}</span>
                <input name="age" type="number" min="1" max="30" value={form.age || ""} onChange={updateField} />
              </label>
              <label className="hpc-form-field hpc-form-field-wide">
                <span>{language === "English" ? "My Home Address" : "माझा घरचा पत्ता"}</span>
                <textarea name="homeAddress" rows="4" value={form.homeAddress || ""} onChange={updateField} />
              </label>
            </div>
          </div>
        </section>

        <section className="hpc-form-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "MY FAMILY" : "माझे कुटुंब"}</span>
              <h2>{language === "English" ? "My Family" : "माझे कुटुंब"}</h2>
            </div>
          </div>
          <textarea
            className="hpc-large-textarea"
            name="familyDescription"
            rows="5"
            value={form.familyDescription || ""}
            onChange={updateField}
            placeholder={language === "English" ? "Describe my family..." : "माझे कुटुंब याबद्दल लिहा..."}
          />
        </section>

        <section className="hpc-form-section hpc-dream-friends-layout">
          <div>
            <div className="hpc-section-heading">
              <div>
                <span>{language === "English" ? "MY DREAM" : "माझी स्वप्ने"}</span>
                <h2>{language === "English" ? "My Dream" : "माझे स्वप्न"}</h2>
              </div>
            </div>
            <label className="hpc-form-field">
              <span>मोठे होऊन मला व्हायचे आहे.</span>
              <textarea
                name="dream"
                rows="7"
                value={form.dream || ""}
                onChange={updateField}
              />
            </label>
          </div>
          <div>
            <div className="hpc-section-heading">
              <div>
                <span>{language === "English" ? "MY FRIENDS" : "माझे मित्र / मैत्रिणी"}</span>
                <h2>{language === "English" ? "My Friends" : "माझे मित्र / मैत्रिणी"}</h2>
              </div>
            </div>
            <div className="hpc-friends-list">
              <p>हे माझे मित्र / मैत्रिणी आहेत.</p>
              {form.friends.map((friend, index) => (
                <div key={index}>
                  <span>{index + 1}.</span>
                  <input
                    type="text"
                    value={friend}
                    onChange={(event) => updateFriend(index, event.target.value)}
                    aria-label={`Friend ${index + 1}`}
                  />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="hpc-form-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "MY FAVOURITE THINGS" : "माझी आवडती गोष्ट"}</span>
              <h2>{language === "English" ? "My Favourite Things" : "माझ्या आवडत्या गोष्टी"}</h2>
            </div>
          </div>
          <div className="hpc-form-grid hpc-favourites-grid">
            <HpcTextField label="Favourite Colour / आवडता रंग" name="favouriteColour" value={form.favouriteColour} onChange={updateField} />
            <HpcTextField label="Favourite Food / आवडते अन्न" name="favouriteFood" value={form.favouriteFood} onChange={updateField} />
            <HpcTextField label="Favourite Animal / आवडते प्राणी" name="favouriteAnimal" value={form.favouriteAnimal} onChange={updateField} />
            <HpcTextField label="Favourite Flower / आवडते फूल" name="favouriteFlower" value={form.favouriteFlower} onChange={updateField} />
            <HpcTextField label="Favourite Game / आवडता खेळ" name="favouriteGame" value={form.favouriteGame} onChange={updateField} />
            <HpcTextField label="Favourite Subject / आवडता विषय" name="favouriteSubject" value={form.favouriteSubject} onChange={updateField} />
          </div>
        </section>

        <section className="hpc-form-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "MY INTERESTS" : "माझी आवड"}</span>
              <h2>{language === "English" ? "My Interests" : "माझी आवड"}</h2>
            </div>
          </div>
          <div className="hpc-interest-grid">
            {INTEREST_OPTIONS.map((interest) => (
              <label key={interest.id} className="hpc-interest-option">
                <input
                  type="checkbox"
                  checked={form.interests.includes(interest.id)}
                  onChange={() => toggleInterest(interest.id)}
                />
                <span>{interest.marathi}</span>
              </label>
            ))}
          </div>
        </section>

        <section className="hpc-form-section">
          <div className="hpc-section-heading">
            <div>
              <span>{language === "English" ? "SPECIAL SKILLS" : "माझी आवड आहे"}</span>
              <h2>{language === "English" ? "Special Skills and Interests" : "माझी विशेष कौशल्ये आणि आवडी"}</h2>
            </div>
          </div>
          <textarea
            className="hpc-large-textarea"
            name="specialSkills"
            rows="5"
            value={form.specialSkills || ""}
            onChange={updateField}
            placeholder={language === "English"
              ? "Describe other skills or activities..."
              : "इतर कौशल्ये, आवडी किंवा नियमित करत असलेल्या कृती लिहा..."}
          />
        </section>

        <div className="hpc-form-actions">
          <button type="button" className="hpc-secondary-action" onClick={backToProfile}>
            <ChevronLeft />
            {language === "English" ? "Back to HPC Profile" : "HPC प्रोफाइलवर परत"}
          </button>
          <button type="button" className="hpc-secondary-action" onClick={saveDraft}>
            <Save />
            {language === "English" ? "Save Draft" : "मसुदा जतन करा"}
          </button>
          <button type="button" className="hpc-primary-action" onClick={saveAndContinue}>
            <School />
            {language === "English" ? "Save and Continue" : "जतन करून पुढे जा"}
          </button>
        </div>
        <HpcClass1PageNav
          currentRoute="/hpc-surroundings"
          stageId={stageId}
          classNumber={classNumber}
          studentKey={studentKey}
          academicYear={academicYear}
          studentName={record?.studentName || ""}
          language={language}
        />
      </form>
    </main>
  );
};

const HpcTextField = ({ label, name, value, onChange }) => (
  <label className="hpc-form-field">
    <span>{label}</span>
    <input type="text" name={name} value={value || ""} onChange={onChange} />
  </label>
);

const calculateAge = (dob) => {
  if (!dob) return "";
  const date = new Date(dob);
  if (Number.isNaN(date.getTime())) return "";
  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  if (
    today.getMonth() < date.getMonth() ||
    (today.getMonth() === date.getMonth() && today.getDate() < date.getDate())
  ) age -= 1;
  return age >= 0 ? String(age) : "";
};

export default HpcMySurroundings;
