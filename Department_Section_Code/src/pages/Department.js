import React, { useState, useEffect } from 'react';
import './Department.css';

const defaultClasses = [
  { value: 'Class I', en: 'Class I', mr: 'इयत्ता पहिली' },
  { value: 'Class II', en: 'Class II', mr: 'इयत्ता दुसरी' },
  { value: 'Class III', en: 'Class III', mr: 'इयत्ता तिसरी' },
  { value: 'Class IV', en: 'Class IV', mr: 'इयत्ता चौथी' },
  { value: 'Class V', en: 'Class V', mr: 'इयत्ता पाचवी' },
  { value: 'Class VI', en: 'Class VI', mr: 'इयत्ता सहावी' },
  { value: 'Class VII', en: 'Class VII', mr: 'इयत्ता सातवी' },
  { value: 'Class VIII', en: 'Class VIII', mr: 'इयत्ता आठवी' },
  { value: 'Class IX', en: 'Class IX', mr: 'इयत्ता नववी' },
  { value: 'Class X', en: 'Class X', mr: 'इयत्ता दहावी' },
  { value: 'Class XI', en: 'Class XI', mr: 'इयत्ता अकरावी' },
  { value: 'Class XII', en: 'Class XII', mr: 'इयत्ता बारावी' },
  { value: 'Class Jr KG', en: 'Class Jr KG', mr: 'इयत्ता ज्युनियर के जी' },
  { value: 'Class Sr KG', en: 'Class Sr KG', mr: 'इयत्ता सिनियर के जी' },
];

function Department() {
  const language =
    localStorage.getItem("language") === "Marathi" ? "Marathi" : "English"
  const [departments, setDepartments] = useState([]);
  const [showInput, setShowInput] = useState(false);
  const [newDepartment, setNewDepartment] = useState('');
  const [classes, setClasses] = useState(defaultClasses);

    // Helper function to get class name based on language
  const getClassName = (classItem) => {
    return language === 'Marathi' ? classItem.mr : classItem.en;
  };
  const [showClassInput, setShowClassInput] = useState(false);
  const [newClass, setNewClass] = useState('');
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [udiseNumber, setUdiseNumber] = useState('');
  const [isVisible, setIsVisible] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editDepartment, setEditDepartment] = useState('');
  const [editedDepartmentName, setEditedDepartmentName] = useState('');
  
const fetchClasses = async () => {
    if (selectedDepartment && udiseNumber) {
        const firebaseUrl = `https://digischoolweb-default-rtdb.firebaseio.com/schoolRegister/${udiseNumber}/department/${selectedDepartment}.json`;
        try {
            const response = await fetch(firebaseUrl);
            if (!response.ok) {
                throw new Error('Failed to fetch classes');
            }
            const data = await response.json();
            if (data && typeof data === 'object') {
                const trueClasses = Object.keys(data)
                    .filter((key) => data[key] === true);
                setSelectedClasses(trueClasses);
            } else {
                setSelectedClasses([]);
            }
        } catch (error) {
            console.error('Error fetching classes:', error);
            alert(`${language === 'English' ? 'Failed to fetch classes: ' : 'वर्ग मिळवता आले नाहीत: '}${error.message}`);
        }
    } else {
        setSelectedClasses([]);
    }
};


  const handleDeleteDepartment = async (deptName) => {
    const confirmation = language === 'English'
      ? `Are you sure you want to delete the department "${deptName}"?`
      : `तुम्हाला "${deptName}" विभाग हटवायचा आहे का?`;
    if (!window.confirm(confirmation)) {
      return;
    }

    const firebaseUrl = `https://digischoolweb-default-rtdb.firebaseio.com/schoolRegister/${udiseNumber}/department/${deptName}.json`;

    try {
      const response = await fetch(firebaseUrl, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete department');
      }

      setDepartments(departments.filter((dept) => dept !== deptName));
      if (selectedDepartment === deptName) {
        setSelectedDepartment('');
        setSelectedClasses([]);
      }
      alert(language === 'English'
        ? `Department "${deptName}" deleted successfully!`
        : `"${deptName}" विभाग यशस्वीरित्या हटवला!`);
    } catch (error) {
      console.error('Error deleting department:', error);
      alert(`${language === 'English' ? 'Failed to delete department: ' : 'विभाग हटवता आला नाही: '}${error.message}`);
    }
  };

  useEffect(() => {
    const effectLanguage = localStorage.getItem("language") === "Marathi" ? "Marathi" : "English";
    const storedUdiseNumber = localStorage.getItem("udiseNumber");
    if (storedUdiseNumber) {
      setUdiseNumber(storedUdiseNumber);
    } else {
      alert(effectLanguage === 'English' ? "UDISE Number is missing!" : "UDISE क्रमांक उपलब्ध नाही!");
      return;
    }

    const firebaseUrl = `https://digischoolweb-default-rtdb.firebaseio.com/schoolRegister/${storedUdiseNumber}/department.json`;
    fetch(firebaseUrl)
      .then((response) => {
        if (!response.ok) {
          throw new Error('Failed to fetch departments');
        }
        return response.json();
      })
     .then((data) => {
        if (data) {
          const departmentNames = Object.keys(data).filter((key) => data[key] && typeof data[key] === 'object');
          setDepartments(departmentNames);

          // Collect all unique classes from all departments
          const allClasses = new Map(defaultClasses.map((classItem) => [classItem.value, classItem]));
          departmentNames.forEach((dept) => {
            const deptData = data[dept];
            if (deptData && typeof deptData === 'object') {
              Object.keys(deptData)
                .filter((key) => deptData[key] === true)
                .forEach((classKey) => {
                  const matchingClass = defaultClasses.find(
                    (classItem) => classItem.value === classKey || classItem.mr === classKey
                  );
                  allClasses.set(classKey, {
                    value: classKey,
                    en: matchingClass ? matchingClass.en : classKey,
                    mr: matchingClass ? matchingClass.mr : classKey,
                  });
                });
            }
          });
          setClasses(Array.from(allClasses.values()).sort((a, b) => a.en.localeCompare(b.en)));
          
        } else {
          setDepartments([]);
        }
      })
      .catch((error) => {
        console.error('Error fetching departments:', error);
        alert(`${effectLanguage === 'English' ? 'Failed to fetch departments: ' : 'विभाग मिळवता आले नाहीत: '}${error.message}`);
      });
  }, []);

useEffect(() => {
    const effectLanguage = localStorage.getItem("language") === "Marathi" ? "Marathi" : "English";
    if (selectedDepartment && udiseNumber) {
        const firebaseUrl = `https://digischoolweb-default-rtdb.firebaseio.com/schoolRegister/${udiseNumber}/department/${selectedDepartment}.json`;
        fetch(firebaseUrl)
            .then((response) => {
                if (!response.ok) {
                    throw new Error('Failed to fetch classes');
                }
                return response.json();
            })
            .then((data) => {
                if (data && typeof data === 'object') {
                    const trueClasses = Object.keys(data)
                        .filter((key) => data[key] === true);
                    setSelectedClasses(trueClasses);
                } else {
                    setSelectedClasses([]);
                }
            })
            .catch((error) => {
                console.error('Error fetching classes:', error);
                alert(`${effectLanguage === 'English' ? 'Failed to fetch classes: ' : 'वर्ग मिळवता आले नाहीत: '}${error.message}`);
            });
    } else {
        setSelectedClasses([]);
    }
}, [selectedDepartment, udiseNumber]);


 const handleSelectChange = (dept) => {
  setSelectedDepartment(dept);
  setShowInput(dept === 'add');
  setIsDropdownOpen(false);
  setIsEditing(false);
  setEditDepartment('');
  setEditedDepartmentName('');
};;

  const handleAddDepartment = async () => {
  if (!newDepartment.trim()) {
    alert(language === 'English' ? 'Please enter a valid department name.' : 'कृपया विभागाचे योग्य नाव टाका.');
    return;
  }

  const departmentName = newDepartment.trim();
  const firebaseUrl = `https://digischoolweb-default-rtdb.firebaseio.com/schoolRegister/${udiseNumber}/department/${departmentName}.json`;

  try {
    if (isEditing) {
      // Fetch existing classes for the department being edited
      const oldDepartmentUrl = `https://digischoolweb-default-rtdb.firebaseio.com/schoolRegister/${udiseNumber}/department/${editDepartment}.json`;
      const response = await fetch(oldDepartmentUrl);
      if (!response.ok) {
        throw new Error('Failed to fetch existing department data');
      }
      const existingData = await response.json();

      // Save new department with existing classes
      const newResponse = await fetch(firebaseUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(existingData || {}),
      });

      if (!newResponse.ok) {
        throw new Error('Failed to update department');
      }

      // Delete old department
      await fetch(oldDepartmentUrl, {
        method: 'DELETE',
      });

      setDepartments(departments.map((dept) => (dept === editDepartment ? departmentName : dept)));
      setSelectedDepartment(departmentName);
      alert(language === 'English' ? 'Department updated successfully!' : 'विभागाचे नाव यशस्वीरित्या बदलले!');
    } else {
      const response = await fetch(firebaseUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      if (!response.ok) {
        throw new Error('Failed to add department');
      }

      setDepartments([...departments, departmentName]);
      setSelectedDepartment(departmentName);
      alert(language === 'English' ? 'Department added successfully!' : 'विभाग यशस्वीरित्या जोडला!');
    }

    setNewDepartment('');
    setNewClass('');
    setShowInput(false);
    setIsEditing(false);
    setEditDepartment('');
    setEditedDepartmentName('');
  } catch (error) {
    console.error('Error processing department:', error);
    alert(`${language === 'English' ? `Failed to ${isEditing ? 'update' : 'add'} department: ` : `विभाग ${isEditing ? 'अपडेट' : 'जोडता'} आला नाही: `}${error.message}`);
  }
};

 const handleCloseInput = () => {
  setShowInput(false);
  setNewDepartment('');
  setSelectedDepartment('');
  setIsEditing(false);
  setEditDepartment('');
  setEditedDepartmentName('');
};

  const handleClassChange = (e) => {
    const { value, checked } = e.target;
    setSelectedClasses((prev) =>
      checked ? [...prev, value] : prev.filter((classItem) => classItem !== value)
    );
  };

  
const handleAddClass = async () => {
    if (!newClass.trim()) {
        alert(language === 'Marathi' ? 'कृपया वर्गाचे नाव प्रविष्ट करा' : 'Please enter a valid class name.');
        return;
    }
    
    const formattedClass = newClass.trim();
    const classExists = classes.some(c => 
        language === 'Marathi' ? c.mr === formattedClass : c.en === formattedClass
    );

    if (!classExists) {
        const newClassObj = { 
            value: formattedClass,
            en: formattedClass, 
            mr: formattedClass 
        };
        
        // Save to Firebase
        const firebaseUrl = `https://digischoolweb-default-rtdb.firebaseio.com/schoolRegister/${udiseNumber}/department/${selectedDepartment}.json`;
        const classData = { [formattedClass]: true }; // Save the new class

        try {
            const response = await fetch(firebaseUrl, {
                method: 'PATCH', // Use PATCH to add new class without overwriting existing ones
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(classData),
            });

            if (!response.ok) {
                throw new Error('Failed to save new class to Firebase');
            }

            // Update local state to include the new class
            setClasses(prevClasses => [...prevClasses, newClassObj]);

            // Fetch updated classes from Firebase
            await fetchClasses(); // Call a function to fetch classes from Firebase

            alert(language === 'English' ? 'Class added successfully!' : 'वर्ग यशस्वीरित्या जोडला!');
        } catch (error) {
            console.error('Error saving class:', error);
            alert(`${language === 'English' ? 'Error saving class: ' : 'वर्ग जतन करताना त्रुटी: '}${error.message}`);
        }
    } else {
        alert(language === 'English' ? 'This class already exists' : 'हा वर्ग आधीच अस्तित्वात आहे');
    }
    
    setNewClass(''); // Clear the input field
    setShowClassInput(false); // Hide the input for adding a new class
};




  const handleCloseClassInput = () => {
    setShowClassInput(false);
    setNewClass('');
  };

const handleSaveToFirebase = async () => {
    if (!selectedDepartment || selectedClasses.length === 0 || !udiseNumber) {
        alert(language === 'English'
          ? 'Please select a department and at least one class.'
          : 'कृपया विभाग आणि किमान एक वर्ग निवडा.');
        return;
    }

    const firebaseUrl = `https://digischoolweb-default-rtdb.firebaseio.com/schoolRegister/${udiseNumber}/department/${selectedDepartment}.json`;
    
    // Create class data based on the selected classes
    const classData = selectedClasses.reduce((acc, classItem) => {
        acc[classItem] = true; // Save the class name directly without any prefixes
        return acc;
    }, {});

    try {
        const response = await fetch(firebaseUrl, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(classData),
        });

        if (!response.ok) {
            throw new Error('Failed to save data to Firebase');
        }

        alert(language === 'English' ? 'Classes saved successfully!' : 'वर्ग यशस्वीरित्या जतन केले!');
        setSelectedDepartment('');
        setSelectedClasses([]);
    } catch (error) {
        console.error('Error saving data:', error);
        alert(`${language === 'English' ? 'Error saving data: ' : 'माहिती जतन करताना त्रुटी: '}${error.message}`);
    }
};







  if (!isVisible) {
    return null;
  }

  const handleEditDepartment = (deptName) => {
  setIsEditing(true);
  setEditDepartment(deptName);
  setEditedDepartmentName(deptName);
  setNewDepartment(deptName);
  setShowInput(true);
  setIsDropdownOpen(false);
};


const renderClasses = () => (
    classes.map((classItem, index) => {
            const isChecked = selectedClasses.includes(classItem.value);
            return (
                <div
                  key={classItem.value || index}
                  className={`department-class-option${isChecked ? ' is-selected' : ''}`}
                >
                    <input
                        className="department-checkbox"
                        type="checkbox"
                        id={`class-${classItem.en}`}
                        value={classItem.value}
                        checked={isChecked}
                        onChange={handleClassChange}
                    />
                    <label
                        htmlFor={`class-${classItem.en}`}
                    >
                        {getClassName(classItem)}
                    </label>
                </div>
            );
        })
);




  
  return (
    <main className="main-content-of-page department-page">
      <div className="department-shell">
        <header className="department-page-header">
          <div>
            <span className="department-page-kicker">
              {language === 'English' ? 'SCHOOL SETTINGS' : 'शाळेची मांडणी'}
            </span>
            <h1>
              {language === 'English' ? 'Department Management' : 'विभाग व्यवस्थापन'}
            </h1>
            <p>
              {language === 'English'
                ? 'Organize departments and assign the classes they serve.'
                : 'विभाग व्यवस्थापित करा आणि त्यांना संबंधित वर्ग नियुक्त करा.'}
            </p>
          </div>
        </header>

        <div className="department-layout">
          <section className="department-panel department-selector-panel">
            <div className="department-panel-heading">
              <span className="department-step">01</span>
              <div>
                <h2>{language === 'English' ? 'Department' : 'विभाग'}</h2>
                <p>
                  {language === 'English'
                    ? 'Select an existing department or create a new one.'
                    : 'विद्यमान विभाग निवडा किंवा नवीन विभाग तयार करा.'}
                </p>
              </div>
            </div>

      <div
        className="department-select"
        role="button"
        tabIndex={0}
        aria-expanded={isDropdownOpen}
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setIsDropdownOpen((isOpen) => !isOpen);
          }
        }}
      >
  <div>
    {selectedDepartment || (language === 'English' ? 'Select Department' : 'विभाग निवडा')}
  </div>
  {isDropdownOpen && (
    <div className="department-options">
      {departments.map((dept, index) => (
        <div
          key={index}
          className="department-option-row"
        >
          <span
            className="department-option-name"
            onClick={(e) => {
              e.stopPropagation();
              handleSelectChange(dept);
            }}
          >
            {dept}
          </span>
          <div className="department-option-actions">
            <i
              className="fa-solid fa-pencil"
              style={{
                color: '#3182ce',
                fontSize: '18px',
                cursor: 'pointer',
                padding: '2px',
                borderRadius: '4px',
                transition: 'background-color 0.2s'
              }}
              onClick={(e) => {
                e.stopPropagation();
                handleEditDepartment(dept);
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e6f0fa'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              title={language === 'English' ? `Edit ${dept}` : `${dept} विभाग संपादित करा`}
              role="button"
              aria-label={language === 'English' ? `Edit department ${dept}` : `${dept} विभाग संपादित करा`}
            ></i>
            <i
              className="fa-solid fa-trash"
              style={{
                color: 'red',
                fontSize: '18px',
                cursor: 'pointer',
                padding: '2px',
                borderRadius: '4px',
                transition: 'background-color 0.2s'
              }}
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteDepartment(dept);
              }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#fee2e2'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              title={language === 'English' ? `Delete ${dept}` : `${dept} विभाग हटवा`}
              role="button"
              aria-label={language === 'English' ? `Delete department ${dept}` : `${dept} विभाग हटवा`}
            ></i>
          </div>
        </div>
      ))}
      <button
        className="department-add-option"
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          handleSelectChange('add');
        }}
      >
        {language === 'English' ? 'Add New Department' : 'नवीन विभाग जोडा'}
      </button>
    </div>
  )}
</div>

{showInput && (
  <div className="department-inline-form">
    <input
      className="department-input"
      type="text"
      value={newDepartment}
      onChange={(e) => setNewDepartment(e.target.value)}
      placeholder={isEditing
        ? (language === 'English' ? "Edit department name" : "विभागाचे नाव बदला")
        : (language === 'English' ? "Enter new department" : "नवीन विभागाचे नाव टाका")}
    />
    <button
      className="department-button"
      type="button"
      onClick={handleAddDepartment}
    >
      {isEditing
        ? (language === 'English' ? 'Update' : 'अपडेट करा')
        : (language === 'English' ? 'Add' : 'जोडा')}
    </button>
    <button
      className="department-button department-button--secondary"
      type="button"
      onClick={handleCloseInput}
    >
      {language === 'English' ? 'Close' : 'बंद करा'}
    </button>
  </div>
)}

        </section>

        <section className="department-panel department-classes-panel">
          <div className="department-panel-heading">
            <span className="department-step">02</span>
            <div>
              <h2>{language === 'English' ? 'Classes' : 'वर्ग'}</h2>
              <p>
                {language === 'English'
                  ? 'Choose the classes assigned to this department.'
                  : 'या विभागासाठी नियुक्त करायचे वर्ग निवडा.'}
              </p>
            </div>
          </div>
            <div className="department-class-grid">
            {renderClasses()}
          </div>

          <button
            className="department-button"
            type="button"
            onClick={() => setShowClassInput(true)}
          >
            {language === 'English' ?  'Add New Class' : 'नवीन वर्ग जोडा' }
          </button>

          {showClassInput && (
            <div className="department-inline-form department-class-form">
              <input
                className="department-input"
                type="text"
                value={newClass}
                onChange={(e) => setNewClass(e.target.value)}
               placeholder={language === 'English' ? 'Enter new class (e.g., Pre-K)' : 'नवीन वर्ग प्रविष्ट करा (उदा. प्री-के)' }
              />
              <button
                className="department-button"
                type="button"
                onClick={handleAddClass}
              >
                {language === 'English' ? 'Add' : 'जोडा'}
              </button>
              <button
                className="department-button department-button--secondary"
                type="button"
                onClick={handleCloseClassInput}
              >
                {language === 'English' ? 'Close' : 'बंद करा'}
              </button>
            </div>
          )}

        <button
          className="department-button department-save-button"
          type="button"
          onClick={handleSaveToFirebase}
        >
          {language === 'English' ? 'Save' : 'जतन करा'}
        </button>
        </section>
      </div>
    </div>
    </main>
  );
}

export default Department;