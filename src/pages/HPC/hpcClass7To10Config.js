export const HPC_SECONDARY_UPPER_CLASSES = [7, 8, 9, 10];
export const HPC_SECONDARY_PDF_PAGE_COUNT = 83;
export const HPC_SECONDARY_TEMPLATE_KEY_PREFIX =
  "digitalSchoolHPCClass7To10AssessmentConfig";

export const isHpcSecondaryFormatClass = (classNumber) =>
  HPC_SECONDARY_UPPER_CLASSES.includes(Number(classNumber));

export const HPC_SECONDARY_MONTHS = [
  { id: "June", marathi: "जून" },
  { id: "July", marathi: "जुलै" },
  { id: "August", marathi: "ऑगस्ट" },
  { id: "September", marathi: "सप्टें." },
  { id: "October", marathi: "ऑक्टो." },
  { id: "November", marathi: "नोव्हें." },
  { id: "December", marathi: "डिसें." },
  { id: "January", marathi: "जाने." },
  { id: "February", marathi: "फेब्रु." },
  { id: "March", marathi: "मार्च" },
  { id: "April", marathi: "एप्रिल" },
  { id: "May", marathi: "मे" },
];

export const HPC_SECONDARY_CAPABILITIES = [
  {
    id: "awareness",
    title: "Awareness",
    marathiTitle: "जाणीवजागृती",
    color: "#189748",
    midColor: "#5bbf7d",
    lightColor: "#b8e4c5",
  },
  {
    id: "sensitivity",
    title: "Sensitivity",
    marathiTitle: "संवेदनशीलता",
    color: "#1584c7",
    midColor: "#58a9dc",
    lightColor: "#b8def4",
  },
  {
    id: "creativity",
    title: "Creativity",
    marathiTitle: "सर्जनशीलता",
    color: "#de2949",
    midColor: "#ea667e",
    lightColor: "#f7bcc6",
  },
];

export const HPC_SECONDARY_LEVELS = [
  { id: "beginner", title: "Beginner", marathiTitle: "प्रारंभिक" },
  { id: "proficient", title: "Proficient", marathiTitle: "प्रवीण" },
  { id: "advanced", title: "Advanced", marathiTitle: "प्रगत" },
];

export const HPC_SECONDARY_INTEREST_OPTIONS = [
  { id: "reading", title: "Reading", marathiTitle: "वाचन" },
  {
    id: "danceSingingMusic",
    title: "Dance, singing or instrumental music",
    marathiTitle: "नृत्य किंवा गायन किंवा वाद्यवादन",
  },
  {
    id: "sportsGames",
    title: "Sports or games",
    marathiTitle: "क्रीडा किंवा खेळ",
  },
  {
    id: "creativeWriting",
    title: "Creative writing",
    marathiTitle: "सर्जनशील लेखन",
  },
  { id: "gardening", title: "Gardening", marathiTitle: "बागकाम" },
  { id: "yoga", title: "Yoga", marathiTitle: "योगासने" },
  { id: "drawing", title: "Drawing", marathiTitle: "चित्रकला" },
  { id: "handicraft", title: "Handicraft", marathiTitle: "हस्तकला" },
  { id: "cooking", title: "Cooking", marathiTitle: "स्वयंपाक" },
  {
    id: "householdHelp",
    title: "Helping with household chores",
    marathiTitle: "घरातील कामांत सहभाग",
  },
];

// Page 3 (भाग अ (२)) — All About Me, Goals, My Learning, For Teachers
export const HPC_SECONDARY_ABOUT_ME_PROMPTS = [
  {
    id: "liveWith",
    prefix: "मी माझ्या",
    suffix: "सोबत राहतो/राहते.",
    english: "I live with my ...",
  },
  {
    id: "livePlace",
    prefix: "आम्ही",
    suffix: "येथे राहतो.",
    english: "We live at ...",
  },
  {
    id: "responsibleFor",
    prefix: "मी",
    suffix: "साठी जबाबदार आहे.",
    english: "I am responsible for ...",
  },
  {
    id: "freeTime",
    prefix: "मोकळा वेळ मी",
    suffix: "करण्यात घालवतो/घालवते.",
    english: "I spend my free time ...",
  },
  {
    id: "canDoBetter",
    prefix: "मला",
    suffix: "मध्ये अधिक चांगले करता येईल.",
    english: "I can do better in ...",
  },
  {
    id: "showCare",
    prefix: "मला इतरांची काळजी वाटते. मी ती",
    suffix: "करून दाखवतो/दाखवते.",
    english: "I care about others and show it by ...",
  },
  {
    id: "proudWhen",
    prefix: "",
    suffix: "तेव्हा मला स्वतःचा अभिमान वाटतो.",
    english: "I feel proud of myself when ...",
  },
];

// Page 4 (भाग अ (३)) — माझे महत्त्वाकांक्षा पत्रक
export const HPC_SECONDARY_ASPIRATION_BOXES = [
  {
    id: "fiveSkills",
    marathi: "माझी महत्त्वाकांक्षा साध्य करण्यासाठी आवश्यक ५ कौशल्ये",
    english: "5 skills needed to achieve my aspiration",
  },
  {
    id: "waysToAchieve",
    marathi: "मी माझी महत्त्वाकांक्षा पुढील मार्गांनी साध्य करीन",
    english: "Ways I will achieve my aspiration",
  },
  {
    id: "requiredHabits",
    marathi: "माझी महत्त्वाकांक्षा साध्य करण्यासाठी माझ्या सवयी अशा असायला हव्यात",
    english: "Habits I should cultivate to achieve my aspiration",
  },
  {
    id: "focusSubjects",
    marathi: "मला ज्या विषयांवर लक्ष केंद्रित करायचे आहे",
    english: "Subjects I want to focus on",
  },
];

export const HPC_SECONDARY_ASPIRATION_COMMITMENTS = [
  {
    id: "guidanceFrom",
    prefix: "माझी महत्त्वाकांक्षा साध्य करण्यासाठी मी",
    suffix: "यांचे मार्गदर्शन घेईन.",
    english: "Person I will take guidance from",
  },
  {
    id: "howHelp",
    prefix: "मला वाटते, ही व्यक्ती मला",
    suffix: "या प्रकारे मदत करेल.",
    english: "How this person will help me",
  },
  {
    id: "willLearnNew",
    prefix: "मी नवीन",
    suffix: "शिकेन.",
    english: "Something new I will learn",
  },
  {
    id: "feelOnSuccess",
    prefix: "माझी महत्त्वाकांक्षा साध्य झाल्यावर मला",
    suffix: "वाटेल.",
    english: "How I will feel upon achieving my aspiration",
  },
  {
    id: "parentsFeel",
    prefix: "माझी महत्त्वाकांक्षा साध्य झाल्यावर माझ्या पालकांना",
    suffix: "वाटेल.",
    english: "How my parents will feel upon achieving my aspiration",
  },
];

// Page 5 (भाग अ (४)) — पालक-शिक्षक भागीदारी पत्रक
export const HPC_SECONDARY_HOME_RESOURCES = [
  { id: "books", marathi: "पुस्तके व नियतकालिके", english: "Books and magazines" },
  { id: "newspapers", marathi: "वृत्तपत्रे", english: "Newspapers" },
  {
    id: "toysGames",
    marathi: "खेळणी, खेळ व क्रीडा साहित्य",
    english: "Toys, games and sports material",
  },
  { id: "phoneComputer", marathi: "फोन व संगणक", english: "Phone and computer" },
  { id: "internet", marathi: "इंटरनेट", english: "Internet" },
  { id: "radio", marathi: "रेडिओ", english: "Radio" },
  { id: "broadcast", marathi: "प्रसारण", english: "Broadcast media" },
  { id: "television", marathi: "दूरदर्शन (टी.व्ही.)", english: "Television (TV)" },
  {
    id: "assistiveTools",
    marathi: "दिव्यांग विद्यार्थ्यासाठी साधने",
    english: "Assistive tools for CWSN",
  },
];

export const HPC_SECONDARY_PARENT_SCALE = [
  { id: "yes", title: "Yes", marathiTitle: "हो" },
  { id: "sometimes", title: "Sometimes", marathiTitle: "कधीकधी" },
  { id: "no", title: "No", marathiTitle: "नाही" },
  { id: "not_sure", title: "Not sure", marathiTitle: "खात्री नाही" },
];

export const HPC_SECONDARY_PARENT_QUESTIONS = [
  {
    id: "p1",
    marathi:
      "१. माझे मूल शाळेत शिकलेल्या नवीन संकल्पनांबाबत शिकण्यास व त्यात सहभागी होण्यास प्रेरित वाटते.",
    english:
      "1. My child feels motivated to learn and participate in new concepts taught at school.",
  },
  {
    id: "p2",
    marathi:
      "२. माझे मूल घरी असे वेळापत्रक पाळते ज्यात अभ्यासक्रम व इतर उपक्रम, सामाजिक संपर्क आणि स्क्रीन टाइम यांचा समावेश असतो.",
    english:
      "2. My child follows a balanced home routine covering study, co-curricular activities, social time, and screen time.",
  },
  {
    id: "p3",
    marathi:
      "३. माझ्या मुलाला इयत्तेच्या स्तरावरील अभ्यासक्रम कठीण वाटतो व त्याला अतिरिक्त साहाय्याची गरज आहे.",
    english:
      "3. My child finds the grade-level syllabus challenging and needs additional support.",
  },
  {
    id: "p4",
    marathi: "४. माझे मूल इयत्तेनुसार चांगली प्रगती करत आहे.",
    english: "4. My child is progressing well as expected for the class.",
  },
];

export const HPC_SECONDARY_SUPPORT_NEEDS = [
  { id: "languages", marathi: "भाषा (R1, R2, R3)", english: "Languages (R1, R2, R3)" },
  { id: "mathematics", marathi: "गणित", english: "Mathematics" },
  { id: "science", marathi: "विज्ञान", english: "Science" },
  { id: "socialScience", marathi: "समाजशास्त्र", english: "Social Science" },
  {
    id: "confidenceIndependence",
    marathi: "आत्मविश्वास व स्वावलंबन वाढवणे",
    english: "Building confidence & independence",
  },
  {
    id: "socialConflictSkills",
    marathi: "सामाजिक कौशल्ये व संघर्ष निराकरण विकसित करणे",
    english: "Developing social skills & conflict resolution",
  },
  {
    id: "handlingEmotions",
    marathi: "राग यांसारख्या कठीण भावना हाताळणे",
    english: "Handling difficult emotions like anger",
  },
  {
    id: "studyTimeManagement",
    marathi: "वेळेचे व्यवस्थापन यांसारखी प्रभावी अभ्यास कौशल्ये विकसित करणे",
    english: "Developing effective study skills & time management",
  },
  {
    id: "skillDigitalLiteracy",
    marathi: "कौशल्य मार्गदर्शन / डिजिटल साक्षरता",
    english: "Skill guidance / digital literacy",
  },
  { id: "other", marathi: "इतर", english: "Other" },
];

// Page 6+ (भाग ब) — उपक्रमाचा दृष्टिकोन (9 options)
export const HPC_SECONDARY_APPROACH_OPTIONS = [
  { id: "artIntegrated", marathi: "कला-एकात्मिक", english: "Art-integrated" },
  { id: "sportsIntegrated", marathi: "क्रीडा-एकात्मिक", english: "Sports-integrated" },
  { id: "toyBased", marathi: "खेळणी-आधारित", english: "Toy-based" },
  { id: "techIntegrated", marathi: "तंत्रज्ञान-एकात्मिक", english: "Technology-integrated" },
  { id: "skillBased", marathi: "कौशल्य-आधारित अध्ययन", english: "Skill-based learning" },
  { id: "experiential", marathi: "अनुभवात्मक अध्ययन", english: "Experiential learning" },
  {
    id: "interdisciplinary",
    marathi: "आंतरविषयक संकल्पना-एकात्मिक",
    english: "Interdisciplinary concept-integrated",
  },
  {
    id: "indianKnowledge",
    marathi: "भारतीय ज्ञान प्रणाली-एकात्मिक",
    english: "Indian Knowledge System-integrated",
  },
  { id: "otherApproach", marathi: "इतर", english: "Other" },
];

// Page 7+ (विद्यार्थ्याचे स्वयं-चिंतन)
export const HPC_SECONDARY_SELF_REFLECTION_SCALE = [
  { id: "yes", title: "Yes", marathiTitle: "हो" },
  { id: "to_some_extent", title: "To some extent", marathiTitle: "काही प्रमाणात" },
  { id: "no", title: "No", marathiTitle: "नाही" },
  { id: "not_sure", title: "Not sure", marathiTitle: "खात्री नाही" },
];

export const HPC_SECONDARY_SELF_REFLECTION_QUESTIONS = [
  {
    id: "sr1",
    marathi: "मला माझा व माझ्या प्रयत्नांचा अभिमान वाटतो.",
    english: "I am proud of myself and my efforts.",
  },
  {
    id: "sr2",
    marathi: "या उपक्रमातून मी जे शिकलो/शिकले ते प्रत्यक्ष जीवनातील प्रसंगांत वापरू शकेन.",
    english: "I can apply what I learned from this activity in real-life situations.",
  },
  {
    id: "sr3",
    marathi: "या उपक्रमात समाविष्ट संकल्पनांबद्दल अधिक शिकण्यासाठी मी प्रेरित आहे.",
    english: "I am motivated to learn more about the concepts in this activity.",
  },
];

// 18 Self-progress statements (6 per capability)
export const HPC_SECONDARY_SELF_STATEMENTS = {
  awareness: [
    { id: "sa1", marathi: "मला काहीतरी नवीन शिकता आले." },
    { id: "sa2", marathi: "मी उपक्रमाच्या प्रत्येक तपशिलाकडे लक्ष दिले." },
    { id: "sa3", marathi: "मला माझ्या भावना समजून घेऊन व्यक्त करता आल्या." },
    { id: "sa4", marathi: "अडचणींच्या वेळी मला स्वतःला व माझ्या सहाध्यायाला प्रेरित करता आले." },
    { id: "sa5", marathi: "उपक्रमादरम्यान नवीन गोष्टी शोधण्याची व शिकण्याची मला उत्सुकता होती." },
    { id: "sa6", marathi: "मला चौकटीबाहेरचे उपाय सुचवता आले." },
  ],
  sensitivity: [
    { id: "ss1", marathi: "मला उपक्रम समजला." },
    { id: "ss2", marathi: "मला उपक्रमावर लक्ष केंद्रित करून त्यात गुंतता आले." },
    { id: "ss3", marathi: "मला माझ्या सहाध्यायांच्या भावना समजल्या." },
    { id: "ss4", marathi: "मला माझ्या सहाध्यायांकडून व शिक्षकांकडून साहाय्य मागता व घेता आले." },
    { id: "ss5", marathi: "उपक्रम करण्याचे नवीन मार्ग मला सुचले." },
    { id: "ss6", marathi: "उपक्रम करताना मला माझी सर्जनशीलता व्यक्त करता आली." },
  ],
  creativity: [
    { id: "sc1", marathi: "मला सूचनांचे पालन करता आले." },
    { id: "sc2", marathi: "मला उपक्रमात उद्देश व अर्थ सापडला." },
    { id: "sc3", marathi: "मला वैयक्तिकरीत्या किंवा गटाचा सदस्य म्हणून योगदान देता आले." },
    { id: "sc4", marathi: "मला काही प्रकारे इतरांना मदत करता आली." },
    { id: "sc5", marathi: "मला नवनवीन कल्पना निर्माण करता आल्या." },
    { id: "sc6", marathi: "मला मोजमापून जोखीम घेता आली." },
  ],
};

// Page 8+ (सहाध्यायी अभिप्राय)
export const HPC_SECONDARY_PEER_REFLECTION_SCALE = [
  { id: "yes", title: "Yes", marathiTitle: "हो" },
  { id: "sometimes", title: "Sometimes", marathiTitle: "कधीकधी" },
  { id: "no", title: "No", marathiTitle: "नाही" },
  { id: "not_sure", title: "Not sure", marathiTitle: "खात्री नाही" },
];

export const HPC_SECONDARY_PEER_REFLECTION_QUESTIONS = [
  {
    id: "pr1",
    marathi: "उपक्रमादरम्यान माझा सहाध्यायी गुंतलेला व प्रेरित होता.",
    english: "During the activity, my peer was engaged and motivated.",
  },
  {
    id: "pr2",
    marathi: "उपक्रमादरम्यान माझ्या सहाध्यायाने आपले विचार व कल्पना प्रभावीपणे मांडल्या.",
    english: "During the activity, my peer expressed ideas and thoughts effectively.",
  },
];

// 18 Peer-progress statements (6 per capability)
export const HPC_SECONDARY_PEER_STATEMENTS = {
  awareness: [
    { id: "pa1", marathi: "माझ्या सहाध्यायाला काहीतरी नवीन शिकता आले." },
    { id: "pa2", marathi: "माझा सहाध्यायी उपक्रमाच्या प्रत्येक तपशिलाकडे लक्ष देत होता." },
    { id: "pa3", marathi: "माझा सहाध्यायी आपल्या भावना चांगल्या प्रकारे व्यक्त करू शकतो/शकते." },
    { id: "pa4", marathi: "माझा सहाध्यायी संपूर्ण उपक्रमात प्रेरित होता." },
    { id: "pa5", marathi: "माझा सहाध्यायी नवीन गोष्टी शिकण्यास उत्सुक होता." },
    { id: "pa6", marathi: "माझा सहाध्यायी चौकटीबाहेरचे उपाय सुचवू शकला." },
  ],
  sensitivity: [
    { id: "ps1", marathi: "माझ्या सहाध्यायाला उपक्रम समजला." },
    { id: "ps2", marathi: "माझा सहाध्यायी उपक्रमावर लक्ष केंद्रित करू शकला." },
    { id: "ps3", marathi: "माझा सहाध्यायी माझ्या भावना चांगल्या प्रकारे समजून घेऊ शकतो/शकते." },
    { id: "ps4", marathi: "माझा सहाध्यायी माझ्याकडून किंवा शिक्षकांकडून मदत/साहाय्य मागू शकला." },
    { id: "ps5", marathi: "माझ्या सहाध्यायाला उपक्रम करण्याचे नवीन मार्ग सुचले." },
    { id: "ps6", marathi: "उपक्रमादरम्यान माझा सहाध्यायी आपली सर्जनशीलता व्यक्त करू शकला." },
  ],
  creativity: [
    { id: "pc1", marathi: "माझ्या सहाध्यायाने सूचनांचे पालन केले." },
    { id: "pc2", marathi: "माझ्या सहाध्यायाला हा उपक्रम अर्थपूर्ण वाटला." },
    { id: "pc3", marathi: "माझ्या सहाध्यायाने उपक्रमाच्या यशात योगदान दिले." },
    { id: "pc4", marathi: "माझा सहाध्यायी काही प्रकारे इतरांना मदत करू शकला." },
    { id: "pc5", marathi: "माझा सहाध्यायी नवनवीन कल्पना निर्माण करू शकला." },
    { id: "pc6", marathi: "माझा सहाध्यायी मोजमापून जोखीम घेऊ शकला." },
  ],
};

// Page 9+ (शिक्षकांचा अभिप्राय) — Strengths & Barriers
export const HPC_SECONDARY_STRENGTH_OPTIONS = [
  { id: "followingInstructions", marathi: "सूचनांचे पालन", english: "Following instructions" },
  { id: "cooperation", marathi: "सहकार्य", english: "Cooperation" },
  { id: "independentWork", marathi: "स्वतंत्र काम", english: "Independent work" },
  { id: "responsibility", marathi: "जबाबदारी", english: "Responsibility" },
  { id: "communication", marathi: "संवाद", english: "Communication" },
  { id: "creativity", marathi: "सर्जनशीलता", english: "Creativity" },
  { id: "solutionFocusedThinking", marathi: "उपायकेंद्री विचार", english: "Solution-focused thinking" },
  { id: "empathy", marathi: "सहानुभूती", english: "Empathy" },
  { id: "concentration", marathi: "एकाग्रता", english: "Concentration" },
  {
    id: "organizationPrioritization",
    marathi: "संघटन व प्राधान्यक्रम",
    english: "Organization & prioritization",
  },
  { id: "other", marathi: "इतर", english: "Other" },
];

export const HPC_SECONDARY_BARRIER_OPTIONS = [
  { id: "lackOfAttention", marathi: "लक्ष न देणे", english: "Lack of attention" },
  { id: "peerPressure", marathi: "सोबत्यांचा दबाव", english: "Peer pressure" },
  { id: "lackOfMotivation", marathi: "प्रेरणेचा अभाव", english: "Lack of motivation" },
  { id: "unclearGoals", marathi: "अस्पष्ट ध्येये", english: "Unclear goals" },
  { id: "lackOfPreparation", marathi: "तयारीचा अभाव", english: "Lack of preparation" },
  { id: "familyIssues", marathi: "कौटुंबिक समस्या", english: "Family issues" },
  { id: "classroomBehavior", marathi: "वर्गातील अयोग्य वर्तन", english: "Inappropriate classroom behavior" },
  { id: "illnessOrInjury", marathi: "गंभीर आजार किंवा दुखापत", english: "Serious illness or injury" },
  { id: "none", marathi: "काहीही नाही", english: "None" },
  { id: "other", marathi: "इतर", english: "Other" },
];

// 9 Subjects matching PDF Pages 6–83
export const HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS = [
  {
    id: "languageR1",
    sectionId: "languageR1",
    title: "Language Education (R1)",
    marathiTitle: "भाषा शिक्षण (R1)",
    capabilityLabels: {
      awareness: "साहित्यिक जाणीवजागृती",
      sensitivity: "साहित्यिक संवेदनशीलता",
      creativity: "साहित्यिक सर्जनशीलता",
    },
  },
  {
    id: "languageR2",
    sectionId: "languageR2",
    title: "Language Education (R2)",
    marathiTitle: "भाषा शिक्षण (R2)",
    capabilityLabels: {
      awareness: "साहित्यिक जाणीवजागृती",
      sensitivity: "साहित्यिक संवेदनशीलता",
      creativity: "साहित्यिक सर्जनशीलता",
    },
  },
  {
    id: "languageR3",
    sectionId: "languageR3",
    title: "Language Education (R3)",
    marathiTitle: "भाषा शिक्षण (R3)",
    capabilityLabels: {
      awareness: "साहित्यिक जाणीवजागृती",
      sensitivity: "साहित्यिक संवेदनशीलता",
      creativity: "साहित्यिक सर्जनशीलता",
    },
  },
  {
    id: "mathematics",
    sectionId: "mathematics",
    title: "Mathematics Education",
    marathiTitle: "गणित शिक्षण",
    capabilityLabels: {
      awareness: "गणितीय जाणीवजागृती",
      sensitivity: "गणितीय संवेदनशीलता",
      creativity: "गणितीय सर्जनशीलता",
    },
  },
  {
    id: "science",
    sectionId: "science",
    title: "Science Education",
    marathiTitle: "विज्ञान शिक्षण",
    capabilityLabels: {
      awareness: "वैज्ञानिक जाणीवजागृती",
      sensitivity: "वैज्ञानिक संवेदनशीलता",
      creativity: "वैज्ञानिक सर्जनशीलता",
    },
  },
  {
    id: "socialScience",
    sectionId: "socialScience",
    title: "Social Science Education",
    marathiTitle: "समाजशास्त्र शिक्षण",
    capabilityLabels: {
      awareness: "सामाजिक जाणीवजागृती",
      sensitivity: "सामाजिक संवेदनशीलता",
      creativity: "सामाजिक सर्जनशीलता",
    },
  },
  {
    id: "artEducation",
    sectionId: "artEducation",
    title: "Art Education",
    marathiTitle: "कला शिक्षण",
    capabilityLabels: {
      awareness: "सौंदर्यविषयक जाणीवजागृती",
      sensitivity: "सौंदर्यविषयक संवेदनशीलता",
      creativity: "सौंदर्यविषयक सर्जनशीलता",
    },
  },
  {
    id: "physicalEducation",
    sectionId: "physicalEducation",
    title: "Physical Education and Well-being",
    marathiTitle: "शारीरिक शिक्षण व कल्याण",
    capabilityLabels: {
      awareness: "जाणीवजागृती",
      sensitivity: "संवेदनशीलता",
      creativity: "सर्जनशीलता",
    },
  },
  {
    id: "skillEducation",
    sectionId: "skillEducation",
    title: "Skill Education",
    marathiTitle: "कौशल्य शिक्षण",
    capabilityLabels: {
      awareness: "जाणीवजागृती",
      sensitivity: "संवेदनशीलता",
      creativity: "सर्जनशीलता",
    },
  },
];

// Stage credit table (तक्ता १) & VET strings verified from PDF Pages 82–83
const SECONDARY_MIDDLE_VET_CRITERIA =
  "• औपचारिक शिक्षण नाही किंवा वाचता-लिहिता येणे; जिथे कामासाठी आवश्यक असेल तिथे एका वर्षाचा अनुभव आणि • २१०-२७० तास व्यावसायिक शिक्षण व प्रशिक्षण / कौशल्य शिक्षण • NSQF स्तर १ सह १ वर्षाचा अनुभव व २१०-२७० तास व्यावसायिक शिक्षण किंवा • ७५० तासांची शिकाऊ उमेदवारी";

const SECONDARY_MIDDLE_VET_ADDITIONAL =
  "सक्षम प्राधिकरणाकडून इयत्ता ५ वी किंवा इयत्ता ८ वी च्या प्रमाणपत्रासाठी NSQF स्तर २ किंवा ३ वरील प्रगत साक्षरता व संख्याज्ञान कौशल्ये";

export const HPC_SECONDARY_CREDIT_NOTES = [
  "प्रत्येक वर्षाचे एकूण श्रेयांक NCF (राष्ट्रीय अभ्यासक्रम आराखडा) मध्ये नमूद केलेल्या तासांच्या प्रमाणात असणे आवश्यक आहे.",
  "स्तंभ २ मधील एकूण श्रेयांक २२.२५ होतात, तर तक्ता १ मध्ये 'HPC पूर्ण केल्याने मिळवलेले श्रेयांक (७०%)' या शीर्षकाखाली ते २८ असणे आवश्यक आहे.",
  "उर्वरित श्रेयांक दप्तराविना दिवसांत (बॅगलेस डेज) घेतलेल्या उपक्रमांसाठी द्यावयाचे आहेत.",
];

export const HPC_CLASS7_TO_10_ACADEMIC_CONFIGS = {
  7: {
    classNumber: 7,
    stageId: "secondary",
    stageTitle: "Secondary Stage",
    referenceStageMarathi: "पूर्व-माध्यमिक स्तर",
    classTitle: "Class 7",
    classMarathiShort: "सातवी",
    classMarathiTitle: "इयत्ता ७ वी",
    stageCheckOptions: ["इयत्ता ६ वी", "इयत्ता ७ वी", "इयत्ता ८ वी"],
    rubricStatus: "pending",
    rubricPendingMessage:
      "Class 7 curricular goals, competencies, learning outcomes, and subject-specific rubric descriptors are pending official Class 7 SCERT curriculum verification (Class 6 sample content is not copied). Configure Class 7 academic content below.",
    creditStatus: "verified",
    creditPendingMessage: "",
    subjects: HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subject) => ({
      ...subject,
      rubric: null,
    })),
    // Verified from HPC_ankit pankaj gavali_6th.pdf Pages 82 & 83 (तक्ता १ & तक्ता ३)
    stageCreditReference: {
      tableTitle: "तक्ता १",
      stageGroup: "माध्यमिक शाळा १२०० तास/वर्ष",
      classRows: [
        {
          gradeAndAnnualCredits: "इयत्ता ७ / ४०",
          hpcCredits70: "२८",
          vetCriteria: SECONDARY_MIDDLE_VET_CRITERIA,
          vetAdditional: SECONDARY_MIDDLE_VET_ADDITIONAL,
          ncfCreditLevel: "१.६७",
          totalCreditPoints: "६७",
          hpcCreditPoints70: "४७",
        },
      ],
    },
    subjectCreditTableTitle: "इयत्ता ७ वी — तक्ता ३",
    subjectCreditTable: [
      { srNo: "१.", subjectId: "languageR1", learningStandard: "भाषा शिक्षण (R1)", hpcCredits70: "१.५१", ncfLevel: "१.६७", creditPoints: "२.५२" },
      { srNo: "२.", subjectId: "languageR2", learningStandard: "भाषा शिक्षण (R2)", hpcCredits70: "१.६३", ncfLevel: "१.६७", creditPoints: "२.७२" },
      { srNo: "३.", subjectId: "languageR3", learningStandard: "भाषा शिक्षण (R3)", hpcCredits70: "१.७५", ncfLevel: "१.६७", creditPoints: "२.९२" },
      { srNo: "४.", subjectId: "mathematics", learningStandard: "गणित शिक्षण", hpcCredits70: "२.६८", ncfLevel: "१.६७", creditPoints: "४.४८" },
      { srNo: "५.", subjectId: "science", learningStandard: "विज्ञान शिक्षण", hpcCredits70: "३.७३", ncfLevel: "१.६७", creditPoints: "६.२३" },
      { srNo: "६.", subjectId: "socialScience", learningStandard: "समाजशास्त्र शिक्षण", hpcCredits70: "३.७३", ncfLevel: "१.६७", creditPoints: "६.२३" },
      { srNo: "७.", subjectId: "artEducation", learningStandard: "कला शिक्षण", hpcCredits70: "२.३३", ncfLevel: "१.६७", creditPoints: "३.८९" },
      { srNo: "८.", subjectId: "physicalEducation", learningStandard: "शारीरिक शिक्षण व कल्याण", hpcCredits70: "२.३३", ncfLevel: "१.६७", creditPoints: "३.८९" },
      { srNo: "९.", subjectId: "skillEducation", learningStandard: "कौशल्य शिक्षण", hpcCredits70: "२.५६", ncfLevel: "१.६७", creditPoints: "४.२८" },
    ],
  },
  8: {
    classNumber: 8,
    stageId: "secondary",
    stageTitle: "Secondary Stage",
    referenceStageMarathi: "पूर्व-माध्यमिक स्तर",
    classTitle: "Class 8",
    classMarathiShort: "आठवी",
    classMarathiTitle: "इयत्ता ८ वी",
    stageCheckOptions: ["इयत्ता ६ वी", "इयत्ता ७ वी", "इयत्ता ८ वी"],
    rubricStatus: "pending",
    rubricPendingMessage:
      "Class 8 curricular goals, competencies, learning outcomes, and subject-specific rubric descriptors are pending official Class 8 SCERT curriculum verification (Class 6 sample content is not copied). Configure Class 8 academic content below.",
    creditStatus: "verified",
    creditPendingMessage: "",
    subjects: HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subject) => ({
      ...subject,
      rubric: null,
    })),
    // Verified from HPC_ankit pankaj gavali_6th.pdf Pages 82 & 83 (तक्ता १ & तक्ता ४)
    stageCreditReference: {
      tableTitle: "तक्ता १",
      stageGroup: "माध्यमिक शाळा १२०० तास/वर्ष",
      classRows: [
        {
          gradeAndAnnualCredits: "इयत्ता ८ / ४०",
          hpcCredits70: "२८",
          vetCriteria: SECONDARY_MIDDLE_VET_CRITERIA,
          vetAdditional: SECONDARY_MIDDLE_VET_ADDITIONAL,
          ncfCreditLevel: "२",
          totalCreditPoints: "८०",
          hpcCreditPoints70: "५६",
        },
      ],
    },
    subjectCreditTableTitle: "इयत्ता ८ वी — तक्ता ४",
    subjectCreditTable: [
      { srNo: "१.", subjectId: "languageR1", learningStandard: "भाषा शिक्षण (R1)", hpcCredits70: "१.५१", ncfLevel: "२", creditPoints: "३.०२" },
      { srNo: "२.", subjectId: "languageR2", learningStandard: "भाषा शिक्षण (R2)", hpcCredits70: "१.६३", ncfLevel: "२", creditPoints: "३.२६" },
      { srNo: "३.", subjectId: "languageR3", learningStandard: "भाषा शिक्षण (R3)", hpcCredits70: "१.७५", ncfLevel: "२", creditPoints: "३.५०" },
      { srNo: "४.", subjectId: "mathematics", learningStandard: "गणित शिक्षण", hpcCredits70: "२.६८", ncfLevel: "२", creditPoints: "५.३६" },
      { srNo: "५.", subjectId: "science", learningStandard: "विज्ञान शिक्षण", hpcCredits70: "३.७३", ncfLevel: "२", creditPoints: "७.४६" },
      { srNo: "६.", subjectId: "socialScience", learningStandard: "समाजशास्त्र शिक्षण", hpcCredits70: "३.७३", ncfLevel: "२", creditPoints: "७.४६" },
      { srNo: "७.", subjectId: "artEducation", learningStandard: "कला शिक्षण", hpcCredits70: "२.३३", ncfLevel: "२", creditPoints: "४.६६" },
      { srNo: "८.", subjectId: "physicalEducation", learningStandard: "शारीरिक शिक्षण व कल्याण", hpcCredits70: "२.३३", ncfLevel: "२", creditPoints: "४.६६" },
      { srNo: "९.", subjectId: "skillEducation", learningStandard: "कौशल्य शिक्षण", hpcCredits70: "२.५६", ncfLevel: "२", creditPoints: "५.१२" },
    ],
  },
  9: {
    classNumber: 9,
    stageId: "secondary",
    stageTitle: "Secondary Stage",
    referenceStageMarathi: "माध्यमिक स्तर",
    classTitle: "Class 9",
    classMarathiShort: "नववी",
    classMarathiTitle: "इयत्ता ९ वी",
    stageCheckOptions: ["इयत्ता ९ वी", "इयत्ता १० वी"],
    rubricStatus: "pending",
    rubricPendingMessage:
      "Class 9 curricular goals, competencies, learning outcomes, and subject-specific rubric descriptors are pending official Class 9 SCERT curriculum verification (Class 6 sample content is not copied). Configure Class 9 academic content below.",
    creditStatus: "pending",
    creditPendingMessage:
      "Class 9 NCF credit values are not present in the Class 6–8 reference PDF. Credit fields remain pending verification and editable rather than copying Class 6–8 figures.",
    subjects: HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subject) => ({
      ...subject,
      rubric: null,
    })),
    stageCreditReference: null,
    subjectCreditTableTitle: "इयत्ता ९ वी — श्रेयांक तक्ता (प्रलंबित / संपादनयोग्य)",
    subjectCreditTable: HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map(
      (subject, idx) => ({
        srNo: `${["१", "२", "३", "४", "५", "६", "७", "८", "९"][idx]}.`,
        subjectId: subject.id,
        learningStandard: subject.marathiTitle,
        hpcCredits70: "",
        ncfLevel: "",
        creditPoints: "",
      })
    ),
  },
  10: {
    classNumber: 10,
    stageId: "secondary",
    stageTitle: "Secondary Stage",
    referenceStageMarathi: "माध्यमिक स्तर",
    classTitle: "Class 10",
    classMarathiShort: "दहावी",
    classMarathiTitle: "इयत्ता १० वी",
    stageCheckOptions: ["इयत्ता ९ वी", "इयत्ता १० वी"],
    rubricStatus: "pending",
    rubricPendingMessage:
      "Class 10 curricular goals, competencies, learning outcomes, and subject-specific rubric descriptors are pending official Class 10 SCERT curriculum verification (Class 6 sample content is not copied). Configure Class 10 academic content below.",
    creditStatus: "pending",
    creditPendingMessage:
      "Class 10 NCF credit values are not present in the Class 6–8 reference PDF. Credit fields remain pending verification and editable rather than copying Class 6–8 figures.",
    subjects: HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subject) => ({
      ...subject,
      rubric: null,
    })),
    stageCreditReference: null,
    subjectCreditTableTitle: "इयत्ता १० वी — श्रेयांक तक्ता (प्रलंबित / संपादनयोग्य)",
    subjectCreditTable: HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map(
      (subject, idx) => ({
        srNo: `${["१", "२", "३", "४", "५", "६", "७", "८", "९"][idx]}.`,
        subjectId: subject.id,
        learningStandard: subject.marathiTitle,
        hpcCredits70: "",
        ncfLevel: "",
        creditPoints: "",
      })
    ),
  },
};

export const getHpcSecondaryAcademicConfig = (classNumber) =>
  HPC_CLASS7_TO_10_ACADEMIC_CONFIGS[Number(classNumber)] || null;

export const HPC_CLASS7_TO_10_PROFILE_SECTIONS = [
  {
    id: "studentIntroduction",
    name: "Student Introduction",
    marathiName: "विद्यार्थी परिचय पत्र",
    defaultPageId: "student-introduction",
  },
  {
    id: "generalInformation",
    name: "General Information & Attendance",
    marathiName: "भाग अ (१) — विद्यार्थी सर्वसाधारण माहिती व उपस्थिती",
    defaultPageId: "general-information",
  },
  {
    id: "allAboutMeAndGoals",
    name: "All About Me & Goal Setting",
    marathiName: "भाग अ (२) — माझ्याबद्दल सर्व काही व ध्येय निश्चिती",
    defaultPageId: "all-about-me",
  },
  {
    id: "aspirationSheet",
    name: "My Aspiration Sheet",
    marathiName: "भाग अ (३) — माझे महत्त्वाकांक्षा पत्रक",
    defaultPageId: "aspiration-sheet",
  },
  {
    id: "parentPartnership",
    name: "Parent–Teacher Partnership Sheet",
    marathiName: "भाग अ (४) — पालक-शिक्षक भागीदारी पत्रक",
    defaultPageId: "parent-partnership",
  },
  ...HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subject) => ({
    id: subject.sectionId,
    name: subject.title,
    marathiName: `भाग ब — ${subject.marathiTitle}`,
    defaultPageId: `${subject.id}-term-1`,
  })),
  {
    id: "academicYearSummary",
    name: "Academic Year Summary",
    marathiName: "भाग क — शैक्षणिक वर्षाचा सारांश",
    defaultPageId: "academic-year-summary",
  },
  {
    id: "ncfCredits",
    name: "HPC Credits & Reference Tables",
    marathiName: "HPC द्वारे मिळवलेले श्रेयांक",
    defaultPageId: "ncf-credits",
  },
];

export const HPC_CLASS7_TO_10_PAGE_DEFINITIONS = [
  {
    id: "student-introduction",
    sectionId: "studentIntroduction",
    type: "introduction",
    title: "Student Introduction",
    marathiTitle: "विद्यार्थी परिचय पत्र",
    pdfPages: "Page 1",
  },
  {
    id: "general-information",
    sectionId: "generalInformation",
    type: "generalInformation",
    title: "General Student Information",
    marathiTitle: "भाग अ (१) — विद्यार्थी सर्वसाधारण माहिती",
    pdfPages: "Page 2",
  },
  {
    id: "all-about-me",
    sectionId: "allAboutMeAndGoals",
    type: "allAboutMe",
    title: "All About Me & Goal Setting",
    marathiTitle: "भाग अ (२) — माझ्याबद्दल सर्व काही ! व ध्येय निश्चिती",
    pdfPages: "Page 3",
  },
  {
    id: "aspiration-sheet",
    sectionId: "aspirationSheet",
    type: "aspirationSheet",
    title: "My Aspiration Sheet",
    marathiTitle: "भाग अ (३) — माझे महत्त्वाकांक्षा पत्रक",
    pdfPages: "Page 4",
  },
  {
    id: "parent-partnership",
    sectionId: "parentPartnership",
    type: "parentPartnership",
    title: "Parent–Teacher Partnership Sheet",
    marathiTitle: "भाग अ (४) — पालक-शिक्षक भागीदारी पत्रक",
    pdfPages: "Page 5",
  },
  ...HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.flatMap((subject, subjectIndex) =>
    ["term-1", "term-2"].map((term, termIndex) => {
      const startPdfPage = 6 + subjectIndex * 8 + termIndex * 4;
      return {
        id: `${subject.id}-${term}`,
        sectionId: subject.sectionId,
        type: "subjectAssessment",
        subjectId: subject.id,
        term,
        title: subject.title,
        marathiTitle: subject.marathiTitle,
        sessionTitle: termIndex === 0 ? "Session 1" : "Session 2",
        marathiSessionTitle: termIndex === 0 ? "सत्र १" : "सत्र २",
        pdfPages: `Pages ${startPdfPage}–${startPdfPage + 3}`,
      };
    })
  ),
  {
    id: "academic-year-summary",
    sectionId: "academicYearSummary",
    type: "summary",
    title: "Academic Year Summary",
    marathiTitle: "भाग क — शैक्षणिक वर्षाचा सारांश",
    pdfPages: "Pages 78–81",
  },
  {
    id: "ncf-credits",
    sectionId: "ncfCredits",
    type: "credits",
    title: "HPC Credits & Reference Tables",
    marathiTitle: "HPC द्वारे मिळवलेले श्रेयांक",
    pdfPages: "Pages 82–83",
  },
];

export const makeBlankSecondaryRubric = () => ({
  awareness: { beginner: "", proficient: "", advanced: "" },
  sensitivity: { beginner: "", proficient: "", advanced: "" },
  creativity: { beginner: "", proficient: "", advanced: "" },
});

export const makeBlankSecondarySubjectFramework = () => ({
  curricularGoals: "",
  competencies: "",
  learningOutcomes: "",
  approaches: {},
  otherApproach: "",
  activityDescription: "",
  assessmentMethod: "",
  customRubric: makeBlankSecondaryRubric(),
});

export const createBlankHpcSecondaryTemplate = (classNumber = 7) => ({
  schemaVersion: 1,
  classNumber: Number(classNumber),
  subjects: Object.fromEntries(
    HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subject) => [
      subject.id,
      {
        "term-1": makeBlankSecondarySubjectFramework(),
        "term-2": makeBlankSecondarySubjectFramework(),
      },
    ])
  ),
});

const normalizeRubric = (raw, subjectTitle, classNumber) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return makeBlankSecondaryRubric();
  }
  const normalized = makeBlankSecondaryRubric();
  HPC_SECONDARY_CAPABILITIES.forEach(({ id: capId }) => {
    const capObj = raw[capId] || {};
    if (typeof capObj !== "object" || Array.isArray(capObj)) {
      throw new Error(
        `The Class ${classNumber} ${subjectTitle} rubric configuration is invalid.`
      );
    }
    HPC_SECONDARY_LEVELS.forEach(({ id: levelId }) => {
      const value = capObj[levelId];
      if (value !== undefined && typeof value !== "string") {
        throw new Error(
          `The Class ${classNumber} ${subjectTitle} rubric configuration is invalid.`
        );
      }
      normalized[capId][levelId] = value || "";
    });
  });
  return normalized;
};

const normalizeSubjectSessionFramework = (raw, subjectTitle, classNumber) => {
  if (raw === undefined || raw === null) {
    return makeBlankSecondarySubjectFramework();
  }
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(
      `The Class ${classNumber} ${subjectTitle} configuration is invalid.`
    );
  }
  const stringFields = [
    "curricularGoals",
    "competencies",
    "learningOutcomes",
    "otherApproach",
    "activityDescription",
    "assessmentMethod",
  ];
  const next = makeBlankSecondarySubjectFramework();
  stringFields.forEach((field) => {
    const val = raw[field];
    if (val !== undefined && typeof val !== "string") {
      throw new Error(
        `The Class ${classNumber} ${subjectTitle} configuration is invalid.`
      );
    }
    next[field] = val || "";
  });
  if (raw.approaches && typeof raw.approaches === "object" && !Array.isArray(raw.approaches)) {
    next.approaches = { ...raw.approaches };
  }
  next.customRubric = normalizeRubric(
    raw.customRubric,
    subjectTitle,
    classNumber
  );
  return next;
};

const normalizeTemplate = (template, classNumber) => {
  if (!template || typeof template !== "object" || !template.subjects) {
    throw new Error(
      `The Class ${classNumber} assessment configuration is invalid.`
    );
  }
  const defaults = createBlankHpcSecondaryTemplate(classNumber);
  const subjects = Object.fromEntries(
    HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subject) => {
      const savedSubject = template.subjects[subject.id] || {};
      if (typeof savedSubject !== "object" || Array.isArray(savedSubject)) {
        throw new Error(
          `The Class ${classNumber} ${subject.title} configuration is invalid.`
        );
      }
      return [
        subject.id,
        {
          "term-1": normalizeSubjectSessionFramework(
            savedSubject["term-1"],
            subject.title,
            classNumber
          ),
          "term-2": normalizeSubjectSessionFramework(
            savedSubject["term-2"],
            subject.title,
            classNumber
          ),
        },
      ];
    })
  );
  return {
    ...defaults,
    ...template,
    schemaVersion: 1,
    classNumber: Number(classNumber),
    subjects,
  };
};

export const getHpcSecondaryTemplateKey = (
  udiseNumber,
  academicYear,
  classNumber = 7
) => {
  const schoolId = String(udiseNumber || "").trim();
  const yearId = String(academicYear || "").trim();
  const cls = Number(classNumber);
  if (!schoolId || !yearId || !isHpcSecondaryFormatClass(cls)) {
    throw new Error(
      "A school UDISE number, academic year, and valid class (7–10) are required for the assessment configuration."
    );
  }
  return `${HPC_SECONDARY_TEMPLATE_KEY_PREFIX}:${schoolId}:${yearId}:${cls}`;
};

export const getHpcSecondaryTemplate = (
  udiseNumber,
  academicYear,
  classNumber = 7
) => {
  const raw = localStorage.getItem(
    getHpcSecondaryTemplateKey(udiseNumber, academicYear, classNumber)
  );
  if (!raw) return createBlankHpcSecondaryTemplate(classNumber);
  return normalizeTemplate(JSON.parse(raw), classNumber);
};

export const saveHpcSecondaryTemplate = (
  udiseNumber,
  academicYear,
  classNumber,
  template
) => {
  const key = getHpcSecondaryTemplateKey(udiseNumber, academicYear, classNumber);
  const merged = normalizeTemplate(template, classNumber);
  localStorage.setItem(key, JSON.stringify(merged));
  return merged;
};

export const getHpcSecondaryPage = (pageId) =>
  HPC_CLASS7_TO_10_PAGE_DEFINITIONS.find((page) => page.id === pageId) || null;

export const getHpcSecondarySubject = (subjectId, classNumber = 7) => {
  const config = getHpcSecondaryAcademicConfig(classNumber);
  return (
    config?.subjects?.find((subject) => subject.id === subjectId) ||
    HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.find(
      (subject) => subject.id === subjectId
    ) ||
    null
  );
};

export const getEffectiveSecondaryRubric = (subject, sessionTemplate) => {
  const base = subject?.rubric || null;
  const custom = sessionTemplate?.customRubric || {};
  return Object.fromEntries(
    HPC_SECONDARY_CAPABILITIES.map(({ id: capId }) => [
      capId,
      Object.fromEntries(
        HPC_SECONDARY_LEVELS.map(({ id: levelId }) => [
          levelId,
          custom?.[capId]?.[levelId] || base?.[capId]?.[levelId] || "",
        ])
      ),
    ])
  );
};

export const getSecondaryStoredPages = (record) =>
  record?.sections?.secondaryHpc?.pages || {};

export const getSecondaryStoredPageStatuses = (record) =>
  record?.secondaryPageStatuses || {};

const getPageData = (record, pageId) =>
  getSecondaryStoredPages(record)[pageId] || {};

export const calculateSecondaryAttendanceTotals = (attendance = {}) => {
  let totalWorking = 0;
  let totalPresent = 0;
  let recordedMonths = 0;
  const byMonth = {};

  HPC_SECONDARY_MONTHS.forEach(({ id }) => {
    const entry = attendance?.[id] || {};
    const workingRaw = String(entry.workingDays ?? "").trim();
    const presentRaw = String(entry.presentDays ?? "").trim();
    const working = workingRaw === "" ? NaN : Number(workingRaw);
    const present = presentRaw === "" ? NaN : Number(presentRaw);

    let percentage = "";
    if (
      Number.isFinite(working) &&
      Number.isFinite(present) &&
      working > 0 &&
      present >= 0
    ) {
      percentage = ((present / working) * 100).toFixed(1);
    }
    if (
      Number.isFinite(working) &&
      working >= 0 &&
      Number.isFinite(present) &&
      present >= 0
    ) {
      totalWorking += working;
      totalPresent += present;
      recordedMonths += 1;
    }
    byMonth[id] = {
      workingDays: workingRaw,
      presentDays: presentRaw,
      percentage,
    };
  });

  const overallPercentage =
    totalWorking > 0 ? ((totalPresent / totalWorking) * 100).toFixed(1) : "0.0";

  return {
    byMonth,
    totalWorking,
    totalPresent,
    overallPercentage,
    recordedMonths,
  };
};

// PDF गुणांकन सूची: प्रारंभिक – ०, १, २ | प्रवीण – ३, ४ | प्रगत – ५, ६
export const calculateStatementScoreAndLevel = (checkedMap = {}, statements = []) => {
  const checkedCount = statements.reduce(
    (sum, item) => sum + (checkedMap?.[item.id] ? 1 : 0),
    0
  );
  const anyChecked = statements.some((item) => Boolean(checkedMap?.[item.id]));
  if (!anyChecked && Object.keys(checkedMap || {}).length === 0) {
    return { count: 0, level: "" };
  }
  const level =
    checkedCount >= 5
      ? "advanced"
      : checkedCount >= 3
        ? "proficient"
        : "beginner";
  return { count: checkedCount, level };
};

export const getSubjectSessionWheelLevels = (pageData = {}) => {
  const teacherRatings = pageData.teacherRatings || {};
  const selfStatements = pageData.selfProgressStatements || {};
  const peerStatements = pageData.peerProgressStatements || {};

  const studentScores = {};
  const peerScores = {};
  const levelsByCapability = {};

  HPC_SECONDARY_CAPABILITIES.forEach(({ id: capId }) => {
    const sScore = calculateStatementScoreAndLevel(
      selfStatements,
      HPC_SECONDARY_SELF_STATEMENTS[capId]
    );
    const pScore = calculateStatementScoreAndLevel(
      peerStatements,
      HPC_SECONDARY_PEER_STATEMENTS[capId]
    );
    studentScores[capId] = sScore;
    peerScores[capId] = pScore;

    const hasSelfActivity =
      Object.values(pageData.selfReflection || {}).some(Boolean) ||
      sScore.count > 0;
    const hasPeerActivity =
      Object.values(pageData.peerReflection || {}).some(Boolean) ||
      pScore.count > 0;

    levelsByCapability[capId] = {
      teacher: teacherRatings[capId] || "",
      student: hasSelfActivity ? sScore.level || "beginner" : "",
      peer: hasPeerActivity ? pScore.level || "beginner" : "",
    };
  });

  return {
    studentScores,
    peerScores,
    levelsByCapability,
  };
};

export const getHpcSecondarySubjectSummary = (record, subjectId) => {
  const distribution = { beginner: 0, proficient: 0, advanced: 0 };
  const sessions = {};

  ["term-1", "term-2"].forEach((term) => {
    const pageData = getPageData(record, `${subjectId}-${term}`);
    const ratings = pageData.teacherRatings || {};
    sessions[term] = {
      awareness: ratings.awareness || "",
      sensitivity: ratings.sensitivity || "",
      creativity: ratings.creativity || "",
      observations: pageData.teacherObservations || "",
      supportPlan: pageData.teacherSupportPlan || "",
    };
    HPC_SECONDARY_CAPABILITIES.forEach(({ id }) => {
      const level = ratings[id];
      if (["beginner", "proficient", "advanced"].includes(level)) {
        distribution[level] += 1;
      }
    });
  });

  const total =
    distribution.beginner + distribution.proficient + distribution.advanced;
  return { distribution, total, sessions };
};

export const getHpcSecondaryOverallDistribution = (record) => {
  const byCapability = Object.fromEntries(
    HPC_SECONDARY_CAPABILITIES.map(({ id }) => [
      id,
      { beginner: 0, proficient: 0, advanced: 0, total: 0 },
    ])
  );
  const overall = { beginner: 0, proficient: 0, advanced: 0, total: 0 };

  HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.forEach((subject) => {
    ["term-1", "term-2"].forEach((term) => {
      const ratings =
        getPageData(record, `${subject.id}-${term}`).teacherRatings || {};
      HPC_SECONDARY_CAPABILITIES.forEach(({ id }) => {
        const level = ratings[id];
        if (["beginner", "proficient", "advanced"].includes(level)) {
          byCapability[id][level] += 1;
          byCapability[id].total += 1;
          overall[level] += 1;
          overall.total += 1;
        }
      });
    });
  });

  return { byCapability, overall };
};

const isNonEmpty = (value) => Boolean(String(value ?? "").trim());

export const isHpcSecondaryPageComplete = (page, data) => {
  if (!page || !data || typeof data !== "object") return false;

  if (page.type === "introduction") {
    return (
      isNonEmpty(data.studentName) &&
      isNonEmpty(data.schoolName) &&
      isNonEmpty(data.className)
    );
  }

  if (page.type === "generalInformation") {
    const attendance = data.attendance || {};
    const validMonths = HPC_SECONDARY_MONTHS.filter(({ id }) => {
      const workingRaw = String(attendance[id]?.workingDays ?? "").trim();
      const presentRaw = String(attendance[id]?.presentDays ?? "").trim();
      if (workingRaw === "" || presentRaw === "") return false;
      const working = Number(workingRaw);
      const present = Number(presentRaw);
      return (
        Number.isFinite(working) &&
        Number.isFinite(present) &&
        working >= 0 &&
        present >= 0 &&
        present <= working
      );
    });
    const invalidMonth = HPC_SECONDARY_MONTHS.some(({ id }) => {
      const workingRaw = String(attendance[id]?.workingDays ?? "").trim();
      const presentRaw = String(attendance[id]?.presentDays ?? "").trim();
      if (workingRaw === "" && presentRaw === "") return false;
      const working = Number(workingRaw);
      const present = Number(presentRaw);
      return (
        workingRaw === "" ||
        presentRaw === "" ||
        !Number.isFinite(working) ||
        !Number.isFinite(present) ||
        working < 0 ||
        present < 0 ||
        present > working
      );
    });
    return (
      !invalidMonth &&
      validMonths.length > 0 &&
      isNonEmpty(data.studentName) &&
      isNonEmpty(data.schoolNameAndAddress)
    );
  }

  if (page.type === "allAboutMe") {
    return (
      HPC_SECONDARY_ABOUT_ME_PROMPTS.every((p) => isNonEmpty(data[p.id])) &&
      isNonEmpty(data.academicGoalReason) &&
      isNonEmpty(data.personalGoalReason)
    );
  }

  if (page.type === "aspirationSheet") {
    return (
      isNonEmpty(data.myAspiration) &&
      HPC_SECONDARY_ASPIRATION_BOXES.every((b) => isNonEmpty(data[b.id])) &&
      HPC_SECONDARY_ASPIRATION_COMMITMENTS.every((c) => isNonEmpty(data[c.id]))
    );
  }

  if (page.type === "parentPartnership") {
    const validScale = new Set(HPC_SECONDARY_PARENT_SCALE.map((o) => o.id));
    const qOk = HPC_SECONDARY_PARENT_QUESTIONS.every((q) =>
      validScale.has(data.understandingChild?.[q.id])
    );
    return qOk && isNonEmpty(data.parentHomeSupportNote);
  }

  if (page.type === "subjectAssessment") {
    const validLevels = new Set(HPC_SECONDARY_LEVELS.map((l) => l.id));
    const validSelf = new Set(
      HPC_SECONDARY_SELF_REFLECTION_SCALE.map((s) => s.id)
    );
    const validPeer = new Set(
      HPC_SECONDARY_PEER_REFLECTION_SCALE.map((s) => s.id)
    );
    const ratingsOk = HPC_SECONDARY_CAPABILITIES.every((cap) =>
      validLevels.has(data.teacherRatings?.[cap.id])
    );
    const selfOk = HPC_SECONDARY_SELF_REFLECTION_QUESTIONS.every((q) =>
      validSelf.has(data.selfReflection?.[q.id])
    );
    const peerOk = HPC_SECONDARY_PEER_REFLECTION_QUESTIONS.every((q) =>
      validPeer.has(data.peerReflection?.[q.id])
    );
    return (
      ratingsOk &&
      selfOk &&
      peerOk &&
      isNonEmpty(data.teacherObservations)
    );
  }

  if (page.type === "summary") {
    const validLevels = new Set(HPC_SECONDARY_LEVELS.map((l) => l.id));
    const allSubjectsRecorded = HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.every(
      (subject) => {
        const savedSummary = data.subjects?.[subject.id]?.capabilityLevels || {};
        return HPC_SECONDARY_CAPABILITIES.every((cap) =>
          validLevels.has(savedSummary[cap.id])
        );
      }
    );
    const overallOk = HPC_SECONDARY_CAPABILITIES.every((cap) =>
      validLevels.has(data.overall?.capabilityLevels?.[cap.id])
    );
    return (
      allSubjectsRecorded && overallOk && isNonEmpty(data.overall?.observation)
    );
  }

  if (page.type === "credits") {
    return Boolean(data.confirmed);
  }

  return false;
};

export const getHpcSecondaryPageStatus = (record, pageId) => {
  const status = getSecondaryStoredPageStatuses(record)[pageId];
  if (status === "Completed" || status === "In Progress") return status;
  return "Pending";
};

export const getHpcSecondaryProfileStatuses = (record) => {
  const sectionPageIds = {
    studentIntroduction: ["student-introduction"],
    generalInformation: ["general-information"],
    allAboutMeAndGoals: ["all-about-me"],
    aspirationSheet: ["aspiration-sheet"],
    parentPartnership: ["parent-partnership"],
    ...Object.fromEntries(
      HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS.map((subject) => [
        subject.sectionId,
        [`${subject.id}-term-1`, `${subject.id}-term-2`],
      ])
    ),
    academicYearSummary: ["academic-year-summary"],
    ncfCredits: ["ncf-credits"],
  };

  return Object.fromEntries(
    Object.entries(sectionPageIds).map(([sectionId, pageIds]) => {
      const statuses = pageIds.map((pageId) =>
        getHpcSecondaryPageStatus(record, pageId)
      );
      const status = statuses.every((item) => item === "Completed")
        ? "Completed"
        : statuses.some((item) => item !== "Pending")
          ? "In Progress"
          : "Not Started";
      return [sectionId, status];
    })
  );
};

export const buildHpcSecondaryPages = (record, template, classNumber = 7) => {
  const classConfig = getHpcSecondaryAcademicConfig(classNumber);
  return HPC_CLASS7_TO_10_PAGE_DEFINITIONS.map((page, index) => {
    const content = getPageData(record, page.id);
    const subject =
      page.type === "subjectAssessment"
        ? getHpcSecondarySubject(page.subjectId, classNumber)
        : null;
    const sessionTemplate = subject
      ? template?.subjects?.[subject.id]?.[page.term] ||
        makeBlankSecondarySubjectFramework()
      : null;
    const subjectFramework = subject
      ? {
          ...sessionTemplate,
          ...(content.framework || {}),
        }
      : null;
    const effectiveRubric = subject
      ? getEffectiveSecondaryRubric(subject, sessionTemplate)
      : null;

    const summary =
      page.type === "summary"
        ? {
            subjects: (
              classConfig?.subjects || HPC_CLASS7_TO_10_SUBJECT_DEFINITIONS
            ).map((subj) => ({
              ...subj,
              ...getHpcSecondarySubjectSummary(record, subj.id),
            })),
            overall: getHpcSecondaryOverallDistribution(record),
          }
        : null;

    return {
      ...page,
      content,
      subject,
      subjectFramework,
      effectiveRubric,
      summary,
      status: getHpcSecondaryPageStatus(record, page.id),
      pageNumber: index + 1,
      pageCount: HPC_CLASS7_TO_10_PAGE_DEFINITIONS.length,
    };
  });
};
