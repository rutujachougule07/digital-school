export const HPC_COMMON_UPPER_CLASSES = [3, 4, 5, 6];
export const HPC_COMMON_PAGE_COUNT = 18;
export const HPC_CLASS3_TEMPLATE_KEY_PREFIX =
  "digitalSchoolHPCClass3AssessmentConfig";
export const HPC_COMMON_TEMPLATE_KEY_PREFIX =
  "digitalSchoolHPCCommonAssessmentConfig";

export const isHpcCommonFormatClass = (classNumber) =>
  HPC_COMMON_UPPER_CLASSES.includes(Number(classNumber));

export const HPC_COMMON_MONTHS = [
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

export const HPC_COMMON_CAPABILITIES = [
  { id: "awareness", title: "Awareness", marathiTitle: "जाणीवजागृती" },
  { id: "sensitivity", title: "Sensitivity", marathiTitle: "संवेदनशीलता" },
  { id: "creativity", title: "Creativity", marathiTitle: "सर्जनशीलता" },
];

export const HPC_COMMON_LEVELS = [
  { id: "beginner", title: "Beginner", marathiTitle: "प्रारंभिक" },
  { id: "proficient", title: "Proficient", marathiTitle: "प्रवीण" },
  { id: "advanced", title: "Advanced", marathiTitle: "प्रगत" },
];

export const HPC_COMMON_INTEREST_OPTIONS = [
  { id: "reading", title: "Reading", marathiTitle: "वाचन" },
  {
    id: "danceSingingMusic",
    title: "Dance, singing or instrumental music",
    marathiTitle: "नृत्य किंवा गायन किंवा वाद्यवादन",
  },
  { id: "sportsGames", title: "Sports or games", marathiTitle: "क्रीडा किंवा खेळ" },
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

export const HPC_COMMON_FOUR_SCALE = [
  { id: "yes", title: "Yes", marathiTitle: "हो" },
  { id: "sometimes", title: "Sometimes", marathiTitle: "कधीकधी" },
  { id: "no", title: "No", marathiTitle: "नाही" },
  { id: "not_sure", title: "Not sure", marathiTitle: "खात्री नाही" },
];

export const HPC_COMMON_SCHOOL_FEELING_QUESTIONS = [
  {
    id: "q1",
    marathi:
      "मला माझ्या भावनांबद्दल बोलता येते, उदा. आनंदी, आत्मविश्वासू, नाराज किंवा रागावलेले.",
    english:
      "I can talk about my feelings, e.g. happy, confident, upset, or angry.",
  },
  {
    id: "q2",
    marathi: "कठीण परिस्थितीत मी स्वतःला शांत करू शकतो/शकते.",
    english: "I can calm myself down in difficult situations.",
  },
  {
    id: "q3",
    marathi: "माझ्या मित्र-मैत्रिणींना कसे वाटते ते मला समजते.",
    english: "I understand how my friends feel.",
  },
  {
    id: "q4",
    marathi: "मी इतरांच्या मतांचा/कल्पनांचा आदर करतो/करते.",
    english: "I respect others' opinions and ideas.",
  },
  {
    id: "q5",
    marathi:
      "भांडणानंतर मित्र-मैत्रिणींमध्ये समेट घडवून आणण्यास मी मदत करू शकतो/शकते.",
    english: "I can help friends make peace after a fight.",
  },
  {
    id: "q6",
    marathi:
      "कोणी दुःखी असेल तेव्हा त्याला/तिला बरे वाटावे यासाठी मी प्रयत्न करू शकतो/शकते.",
    english: "When someone is sad, I can try to make them feel better.",
  },
  {
    id: "q7",
    marathi: "मी शाळेत चांगली कामगिरी करतो/करते.",
    english: "I do well at school.",
  },
];

export const HPC_COMMON_PEER_FEEDBACK_QUESTIONS = [
  {
    id: "q1",
    marathi:
      "माझ्या मित्र/मैत्रिणीला त्याच्या/तिच्या भावनांबद्दल बोलता येते, उदा. आनंदी, आत्मविश्वासू, नाराज किंवा रागावलेले.",
    english:
      "My friend can talk about their feelings, e.g. happy, confident, upset, or angry.",
  },
  {
    id: "q2",
    marathi:
      "माझा मित्र/माझी मैत्रीण कठीण परिस्थितीत स्वतःला शांत करू शकतो/शकते.",
    english: "My friend can calm themselves down in difficult situations.",
  },
  {
    id: "q3",
    marathi:
      "माझ्या मित्र/मैत्रिणीला त्याच्या/तिच्या मित्र-मैत्रिणींना कसे वाटते ते समजते.",
    english: "My friend understands how their friends feel.",
  },
  {
    id: "q4",
    marathi: "माझा मित्र/माझी मैत्रीण इतरांच्या मतांचा/कल्पनांचा आदर करतो/करते.",
    english: "My friend respects others' opinions and ideas.",
  },
  {
    id: "q5",
    marathi:
      "माझा मित्र/माझी मैत्रीण भांडणानंतर इतरांमध्ये समेट घडवून आणण्यास मदत करू शकतो/शकते.",
    english: "My friend can help others make peace after a fight.",
  },
  {
    id: "q6",
    marathi:
      "कोणी दुःखी असेल तेव्हा माझा मित्र/माझी मैत्रीण त्याला/तिला बरे वाटावे यासाठी प्रयत्न करू शकतो/शकते.",
    english: "When someone is sad, my friend tries to make them feel better.",
  },
];

export const HPC_COMMON_HOME_RESOURCES = [
  { id: "booksMagazines", marathi: "पुस्तके व नियतकालिके", english: "Books and magazines" },
  { id: "newspapers", marathi: "वृत्तपत्रे", english: "Newspapers" },
  {
    id: "toysGamesSports",
    marathi: "खेळणी, खेळ व क्रीडा साहित्य",
    english: "Toys, games and sports equipment",
  },
  { id: "phoneComputer", marathi: "फोन व संगणक", english: "Phone and computer" },
  { id: "internet", marathi: "इंटरनेट", english: "Internet" },
  { id: "radio", marathi: "रेडिओ", english: "Radio" },
  { id: "broadcast", marathi: "प्रसारण", english: "Broadcast" },
  { id: "television", marathi: "दूरदर्शन (टी.व्ही.)", english: "Television (TV)" },
  {
    id: "assistiveDevices",
    marathi: "दिव्यांग विद्यार्थ्यांसाठी साधने",
    english: "Assistive devices for CWSN",
  },
];

export const HPC_COMMON_PARENT_QUESTIONS = [
  {
    id: "q1",
    marathi: "माझे मूल वर्ग व शाळा ही स्वागतशील व सुरक्षित जागा आहे असे मानते.",
    english: "My child considers the classroom and school a welcoming and safe place.",
  },
  {
    id: "q2",
    marathi: "माझे मूल शाळेतील शैक्षणिक व इतर उपक्रमांमध्ये सहभागी होते.",
    english: "My child participates in academic and co-curricular activities at school.",
  },
  {
    id: "q3",
    marathi: "माझ्या मुलाला इयत्तेच्या स्तरावरील अभ्यासक्रम कठीण वाटतो.",
    english: "My child finds the grade-level curriculum difficult.",
  },
  {
    id: "q4",
    marathi: "माझे मूल इयत्तेनुसार चांगली प्रगती करत आहे.",
    english: "My child is making good progress according to the grade level.",
  },
  {
    id: "q5",
    marathi: "माझ्या मुलाला शाळेकडून आवश्यक ते साहाय्य मिळत आहे.",
    english: "My child receives the required support from the school.",
  },
  {
    id: "q6",
    marathi:
      "माझे मूल आपल्या भावनांबद्दल बोलू शकते, उदा. आनंदी, आत्मविश्वासू, नाराज किंवा रागावलेले.",
    english:
      "My child can talk about their feelings, e.g. happy, confident, upset, or angry.",
  },
  {
    id: "q7",
    marathi: "माझे मूल कठीण परिस्थितीत स्वतःला शांत करू शकते.",
    english: "My child can calm themselves down in difficult situations.",
  },
  {
    id: "q8",
    marathi: "माझ्या मुलाला त्याच्या/तिच्या मित्र-मैत्रिणींना कसे वाटते ते समजते.",
    english: "My child understands how their friends feel.",
  },
  {
    id: "q9",
    marathi: "माझे मूल इतरांच्या मतांचा/कल्पनांचा आदर करते.",
    english: "My child respects others' opinions and ideas.",
  },
  {
    id: "q10",
    marathi:
      "माझे मूल भांडणानंतर आपल्या मित्र-मैत्रिणींमध्ये समेट घडवून आणण्यास मदत करू शकते.",
    english: "My child can help friends make peace after a fight.",
  },
  {
    id: "q11",
    marathi:
      "कोणी दुःखी असेल तेव्हा माझे मूल त्याला/तिला बरे वाटावे यासाठी प्रयत्न करू शकते.",
    english: "When someone is sad, my child tries to make them feel better.",
  },
];

export const HPC_COMMON_SUPPORT_AREAS = [
  { id: "oralCommunication", marathi: "मौखिक संवाद (R1 किंवा R2)", english: "Oral communication (R1 or R2)" },
  { id: "reading", marathi: "वाचन", english: "Reading" },
  { id: "numbersMath", marathi: "संख्या व गणित", english: "Numbers and mathematics" },
  { id: "confidence", marathi: "आत्मविश्वास", english: "Confidence" },
  { id: "workingWithPeers", marathi: "मुलांसोबत काम करणे", english: "Working with peers" },
  {
    id: "workingIndependentlyAtHome",
    marathi: "घरी स्वतंत्रपणे काम करणे",
    english: "Working independently at home",
  },
];

export const HPC_COMMON_SUBJECT_SELF_SCALE = [
  { id: "yes", title: "Yes", marathiTitle: "हो" },
  { id: "no", title: "No", marathiTitle: "नाही" },
  { id: "dont_know", title: "Don't know", marathiTitle: "माहीत नाही" },
];

export const HPC_COMMON_SUBJECT_SELF_QUESTIONS = [
  {
    id: "q1",
    marathi: "मी माझ्या शिक्षकांच्या सूचनांचे पालन केले.",
    english: "I followed my teachers' instructions.",
  },
  {
    id: "q2",
    marathi: "हे काम करायला मला आवडले.",
    english: "I enjoyed doing this work.",
  },
  {
    id: "q3",
    marathi: "मला समजले नाही तेव्हा मी मदत मागितली.",
    english: "I asked for help when I did not understand.",
  },
  {
    id: "q4",
    marathi: "या कामात मी माझे सर्वोत्तम प्रयत्न केले.",
    english: "I put my best effort into this work.",
  },
  {
    id: "q5",
    marathi: "मला माझ्या कामाचा अभिमान वाटतो.",
    english: "I feel proud of my work.",
  },
  {
    id: "q6",
    marathi: "हे काम मला पुन्हा करायला आवडेल.",
    english: "I would like to do this work again.",
  },
  {
    id: "q7",
    marathi: "माझ्या वर्गमित्र/मैत्रिणींसोबत काम करायला मला आवडले.",
    english: "I liked working with my classmates.",
  },
  {
    id: "q8",
    marathi: "मी वर्गमित्रांकडे मदत मागू शकलो/शकले आणि त्यांनी मला मदत केली.",
    english: "I could ask my classmates for help and they helped me.",
  },
];

const ART_EDUCATION_STANDARD_NOTE =
  "अध्ययन मानक १ मध्ये या अभ्यासक्रम क्षेत्रासाठी अभ्यासक्रमाची ध्येये व क्षमता यांचा संपूर्ण परिघ दिलेला आहे. कला किंवा शारीरिक शिक्षणासाठी आवश्यक संसाधने उपलब्ध करून देणे शक्य होताच सर्व शाळांनी हे साध्य करावे. अध्ययन मानक १ मध्ये अध्ययन मानक २ हा उपसंच समाविष्ट आहे; तो या NCF च्या अंमलबजावणीच्या सुरुवातीपासूनच सर्व शाळांनी साध्य करणे शक्य आहे व केले पाहिजे. (NCFSE, २०२३, १.५.१, परिच्छेद क)";

export const HPC_COMMON_SUBJECT_DEFINITIONS = [
  {
    id: "languageR1",
    sectionId: "languageR1",
    title: "Language Education (R1)",
    marathiTitle: "भाषा शिक्षण (R1)",
    subjectDisplayLabel: "भाषा शिक्षण (R1)",
    standardNote: "",
  },
  {
    id: "languageR2",
    sectionId: "languageR2",
    title: "Language Education (R2)",
    marathiTitle: "भाषा शिक्षण (R2)",
    subjectDisplayLabel: "भाषा शिक्षण (R2)",
    standardNote: "",
  },
  {
    id: "mathematics",
    sectionId: "mathematics",
    title: "Mathematics Education",
    marathiTitle: "गणित शिक्षण",
    subjectDisplayLabel: "गणित शिक्षण",
    standardNote: "",
  },
  {
    id: "worldAroundUs",
    sectionId: "worldAroundUs",
    title: "The World Around Us",
    marathiTitle: "आपल्या भोवतालचे जग",
    subjectDisplayLabel: "आपल्या भोवतालचे जग",
    standardNote: "",
  },
  {
    id: "artEducation",
    sectionId: "artEducation",
    title: "Art Education (AE)",
    marathiTitle: "कला शिक्षण (AE)",
    subjectDisplayLabel:
      "अध्ययन मानक १ व २ : कला शिक्षण (AE) — दृश्यकला (VA) / रंगभूमी (T) / संगीत (MU) / नृत्य व हालचाल (DM)",
    standardNote: ART_EDUCATION_STANDARD_NOTE,
  },
  {
    id: "physicalEducation",
    sectionId: "physicalEducation",
    title: "Physical Education and Well-being",
    marathiTitle: "शारीरिक शिक्षण व कल्याण",
    subjectDisplayLabel: "अध्ययन मानक १ व २ : शारीरिक शिक्षण व कल्याण",
    standardNote: ART_EDUCATION_STANDARD_NOTE,
  },
];

// Class 3 verified rubrics directly extracted from HPC_abhi_3rd.pdf (Pages 7-30).
export const HPC_CLASS3_RUBRICS = {
  languageR1: {
    awareness: {
      beginner: "मदतीने साधे शब्द व छोटी वाक्ये वाचतो व बोलतो.",
      proficient: "परिचित उतारा स्पष्टपणे वाचतो व मुख्य मुद्दे ओळखतो.",
      advanced:
        "अनोळखी मजकूर अस्खलित वाचून सखोल अर्थ लावतो व स्पष्ट मत मांडतो.",
    },
    sensitivity: {
      beginner: "ऐकताना लक्ष देतो व परिचित भावना ओळखतो.",
      proficient: "मित्रांचे विचार शांतपणे ऐकून आदरपूर्वक प्रतिसाद देतो.",
      advanced: "कथेतील पात्रांच्या भावना समजून संवेदनशीलतेने चर्चा करतो.",
    },
    creativity: {
      beginner: "दिलेल्या नमुन्यानुसार साधी वाक्ये तयार करतो.",
      proficient: "चित्रावरून स्वतःची छोटी गोष्ट किंवा संवाद रचतो.",
      advanced: "कल्पक शब्दांचा वापर करून स्वतंत्र कविता, कथा व नाट्यीकरण करतो.",
    },
  },
  languageR2: {
    awareness: {
      beginner: "शिक्षकांच्या मदतीने परिचित इंग्रजी शब्द ओळखतो व उच्चारतो.",
      proficient: "साधी इंग्रजी वाक्ये वाचतो व दैनंदिन सूचना समजतो.",
      advanced: "सहजपणे छोटे इंग्रजी संवाद बोलतो व नवीन शब्दांचा अर्थ लावतो.",
    },
    sensitivity: {
      beginner: "जोडीदाराचे बोलणे लक्षपूर्वक ऐकतो.",
      proficient: "संवाद साधताना मित्रांच्या चुकांवर न हसता मदत करतो.",
      advanced: "गटकार्यात इतरांना इंग्रजी बोलण्यासाठी प्रोत्साहन देतो.",
    },
    creativity: {
      beginner: "दिलेल्या शब्दांचा वापर करून साधे चित्र नाव देतो.",
      proficient: "ओळखीच्या शब्दांतून नवीन छोटी वाक्ये तयार करतो.",
      advanced: "स्वतःचे छोटे संवाद, चित्रावर आधारित गोष्ट इंग्रजीत मांडतो.",
    },
  },
  mathematics: {
    awareness: {
      beginner:
        "मूर्त वस्तूंच्या मदतीने संख्या मोजतो व साधी बेरीज-वजाबाकी करतो.",
      proficient: "चारही मूलभूत क्रिया अचूक करतो व आकार ओळखतो.",
      advanced: "शाब्दिक उदाहरणे व बहु-पायरी कोडी तार्किक पद्धतीने सोडवतो.",
    },
    sensitivity: {
      beginner: "गटकार्यात गणितीय साहित्य काळजीपूर्वक हाताळतो.",
      proficient: "इतर मित्रांच्या पद्धती ऐकून घेतो व सहकार्य करतो.",
      advanced: "अडचण असलेल्या मित्राला गणितीय संकल्पना समजावून सांगतो.",
    },
    creativity: {
      beginner: "दिलेला आकृतिबंध पुढे चालू ठेवतो.",
      proficient: "उदाहरण सोडवण्यासाठी एकापेक्षा अधिक मार्ग वापरतो.",
      advanced: "स्वतःची गणितीय कोडी व नवीन आकृतिबंध तयार करतो.",
    },
  },
  worldAroundUs: {
    awareness: {
      beginner: "परिसरातील परिचित झाडे, प्राणी व वस्तू ओळखतो.",
      proficient: "निरीक्षणाच्या आधारे घटकांचे वर्गीकरण व तुलना करतो.",
      advanced: "निसर्गातील परस्परसंबंध व कार्यकारणभाव स्पष्टपणे समजावून सांगतो.",
    },
    sensitivity: {
      beginner: "परिसरातील प्राणी व वनस्पतींबद्दल कुतूहल दाखवतो.",
      proficient: "पाणी, वीज व झाडांची काळजी घेतो व कचरा योग्य जागी टाकतो.",
      advanced: "पर्यावरण रक्षणासाठी इतरांना प्रेरित करतो व कृतिशील पुढाकार घेतो.",
    },
    creativity: {
      beginner: "पाहिलेली चित्रे व पाने नोंदवहीत चिकटवतो.",
      proficient: "निरीक्षणावर आधारित तक्ते, मॉडेल किंवा पोस्टर तयार करतो.",
      advanced: "टाकाऊ वस्तूंपासून उपयुक्त वस्तू व नावीन्यपूर्ण प्रकल्प सादर करतो.",
    },
  },
  artEducation: {
    awareness: {
      beginner: "मूलभूत रंग, आकार, सूर किंवा हालचाली ओळखतो.",
      proficient: "सूचनेनुसार योग्य रंगसंगती, ताल व अभिनयाचा वापर करतो.",
      advanced: "कलाकृतीतील बारकावे, समतोल व भाव अचूकपणे साधतो.",
    },
    sensitivity: {
      beginner: "इतरांच्या कलाकृती आवडीने पाहतो/ऐकतो.",
      proficient: "मित्रांच्या सादरीकरणाचे कौतुक करतो व साहित्याची जपणूक करतो.",
      advanced: "सांस्कृतिक विविधतेचा आदर करतो व कलाकृतीतून संवेदनशील संदेश देतो.",
    },
    creativity: {
      beginner: "दिलेल्या नमुन्याचे अनुकरण करून कलाकृती बनवतो.",
      proficient: "स्वतःच्या कल्पनेने रंग, आकार किंवा चालींमध्ये बदल करतो.",
      advanced: "पूर्णपणे नाविन्यपूर्ण व स्वतंत्र कलाकृती किंवा सादरीकरण निर्माण करतो.",
    },
  },
  physicalEducation: {
    awareness: {
      beginner: "साध्या हालचाली व खेळाचे प्राथमिक नियम समजून करतो.",
      proficient: "खेळातील सर्व हालचाली योग्य समन्वयाने व नियमानुसार करतो.",
      advanced: "तांत्रिक कौशल्ये, वेग, चपळता व डावपेच यांचा प्रभावी वापर करतो.",
    },
    sensitivity: {
      beginner: "खेळताना स्वतःच्या सुरक्षिततेची काळजी घेतो.",
      proficient: "संघभावना जपतो, हरल्यास वा जिंकल्यास संयम ठेवतो.",
      advanced: "सर्व सहकाऱ्यांना सोबत घेतो व दिव्यांग किंवा नवीन मित्रांना मदत करतो.",
    },
    creativity: {
      beginner: "सांगितलेल्या व्यायाम प्रकारांचा सराव करतो.",
      proficient: "खेळात परिस्थितीनुसार नवीन युक्त्या व हालचाली करतो.",
      advanced: "नवीन खेळ किंवा व्यायाम गटउपक्रमांचे नेतृत्व करतो.",
    },
  },
};

export const HPC_CLASS3_SUBJECTS = HPC_COMMON_SUBJECT_DEFINITIONS.map(
  (subject) => ({
    ...subject,
    rubric: HPC_CLASS3_RUBRICS[subject.id],
  })
);

const PREPARATORY_STAGE_NOTE =
  "टीप : प्रत्येक वर्षासाठीचे एकूण श्रेयांक NCF (राष्ट्रीय अभ्यासक्रम आराखडा) मध्ये नमूद केलेल्या तासांच्या प्रमाणात असणे आवश्यक आहे.";

const PREPARATORY_VET_REQUIREMENT =
  "सक्षम प्राधिकरणाकडून इयत्ता ३ किंवा इयत्ता ५ च्या प्रमाणपत्रासाठी NSQF स्तर १/२ वरील पायाभूत साक्षरता व संख्याज्ञान";

export const HPC_CLASS_ACADEMIC_CONFIGS = {
  3: {
    classNumber: 3,
    stageId: "preparatory",
    stageTitle: "Preparatory Stage",
    stageMarathiTitle: "पूर्वतयारी स्तर",
    classTitle: "Class 3",
    classMarathiShort: "तिसरी",
    classMarathiTitle: "इयत्ता ३ री",
    rubricStatus: "verified",
    rubricPendingMessage: "",
    creditStatus: "verified",
    creditPendingMessage: "",
    subjects: HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => ({
      ...subject,
      rubric: HPC_CLASS3_RUBRICS[subject.id],
    })),
    stageCreditReference: {
      stageGroup: "इयत्ता ३, ४ व ५ (१००० तास/वर्ष)",
      classRow: {
        gradeAndAnnualCredits: "इयत्ता ३ / ३३",
        hpcCredits70: "२३.१",
        vetRequirement: PREPARATORY_VET_REQUIREMENT,
        ncfCreditLevel: "०.६",
        totalCreditPoints: "२०",
        hpcCreditPoints70: "१४",
      },
      note: PREPARATORY_STAGE_NOTE,
    },
    subjectCreditTable: [
      {
        srNo: "१",
        subjectId: "languageR1",
        learningStandard: "भाषा शिक्षण (R1)",
        hpcCredits70: "४.२",
        ncfLevel: "०.६",
        creditPoints: "२.५२",
      },
      {
        srNo: "२",
        subjectId: "languageR2",
        learningStandard: "भाषा शिक्षण (R2)",
        hpcCredits70: "४.४",
        ncfLevel: "०.६",
        creditPoints: "२.६४",
      },
      {
        srNo: "३",
        subjectId: "mathematics",
        learningStandard: "गणित शिक्षण",
        hpcCredits70: "४.३",
        ncfLevel: "०.६",
        creditPoints: "२.५८",
      },
      {
        srNo: "४",
        subjectId: "worldAroundUs",
        learningStandard: "आपल्या भोवतालचे जग",
        hpcCredits70: "४.६",
        ncfLevel: "०.६",
        creditPoints: "२.७६",
      },
      {
        srNo: "५",
        subjectId: "artEducation",
        learningStandard: "कला शिक्षण",
        hpcCredits70: "२.३",
        ncfLevel: "०.६",
        creditPoints: "१.३८",
      },
      {
        srNo: "६",
        subjectId: "physicalEducation",
        learningStandard: "शारीरिक शिक्षण व कल्याण",
        hpcCredits70: "२.३",
        ncfLevel: "०.६",
        creditPoints: "१.३८",
      },
    ],
  },
  4: {
    classNumber: 4,
    stageId: "preparatory",
    stageTitle: "Preparatory Stage",
    stageMarathiTitle: "पूर्वतयारी स्तर",
    classTitle: "Class 4",
    classMarathiShort: "चौथी",
    classMarathiTitle: "इयत्ता ४ थी",
    rubricStatus: "pending",
    rubricPendingMessage:
      "Class 4 subject-specific rubric descriptors are pending official Class 4 reference verification (not copied from Class 3). You can configure Class 4 rubric descriptors, competencies, and outcomes below.",
    creditStatus: "verified",
    creditPendingMessage: "",
    subjects: HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => ({
      ...subject,
      rubric: null,
    })),
    // Verified from HPC_abhi_3rd.pdf Pages 34 & 35 (इयत्ता ४ थी)
    stageCreditReference: {
      stageGroup: "इयत्ता ३, ४ व ५ (१००० तास/वर्ष)",
      classRow: {
        gradeAndAnnualCredits: "इयत्ता ४ / ३३",
        hpcCredits70: "२३.१",
        vetRequirement: PREPARATORY_VET_REQUIREMENT,
        ncfCreditLevel: "०.८",
        totalCreditPoints: "२६",
        hpcCreditPoints70: "१८",
      },
      note: PREPARATORY_STAGE_NOTE,
    },
    subjectCreditTable: [
      {
        srNo: "१",
        subjectId: "languageR1",
        learningStandard: "भाषा शिक्षण (R1)",
        hpcCredits70: "४.२",
        ncfLevel: "०.८",
        creditPoints: "३.४",
      },
      {
        srNo: "२",
        subjectId: "languageR2",
        learningStandard: "भाषा शिक्षण (R2)",
        hpcCredits70: "४.४",
        ncfLevel: "०.८",
        creditPoints: "३.५",
      },
      {
        srNo: "३",
        subjectId: "mathematics",
        learningStandard: "गणित शिक्षण",
        hpcCredits70: "४.३",
        ncfLevel: "०.८",
        creditPoints: "३.४",
      },
      {
        srNo: "४",
        subjectId: "worldAroundUs",
        learningStandard: "आपल्या भोवतालचे जग",
        hpcCredits70: "४.६",
        ncfLevel: "०.८",
        creditPoints: "३.७",
      },
      {
        srNo: "५",
        subjectId: "artEducation",
        learningStandard: "कला शिक्षण",
        hpcCredits70: "२.३",
        ncfLevel: "०.८",
        creditPoints: "१.८",
      },
      {
        srNo: "६",
        subjectId: "physicalEducation",
        learningStandard: "शारीरिक शिक्षण व कल्याण",
        hpcCredits70: "२.३",
        ncfLevel: "०.८",
        creditPoints: "१.८",
      },
    ],
  },
  5: {
    classNumber: 5,
    stageId: "preparatory",
    stageTitle: "Preparatory Stage",
    stageMarathiTitle: "पूर्वतयारी स्तर",
    classTitle: "Class 5",
    classMarathiShort: "पाचवी",
    classMarathiTitle: "इयत्ता ५ वी",
    rubricStatus: "pending",
    rubricPendingMessage:
      "Class 5 subject-specific rubric descriptors are pending official Class 5 reference verification (not copied from Class 3). You can configure Class 5 rubric descriptors, competencies, and outcomes below.",
    creditStatus: "verified",
    creditPendingMessage: "",
    subjects: HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => ({
      ...subject,
      rubric: null,
    })),
    // Verified from HPC_abhi_3rd.pdf Pages 34 & 35 (इयत्ता ५ वी)
    stageCreditReference: {
      stageGroup: "इयत्ता ३, ४ व ५ (१००० तास/वर्ष)",
      classRow: {
        gradeAndAnnualCredits: "इयत्ता ५ / ३३",
        hpcCredits70: "२३.१",
        vetRequirement: PREPARATORY_VET_REQUIREMENT,
        ncfCreditLevel: "१.०",
        totalCreditPoints: "३३",
        hpcCreditPoints70: "२३",
      },
      note: PREPARATORY_STAGE_NOTE,
    },
    subjectCreditTable: [
      {
        srNo: "१",
        subjectId: "languageR1",
        learningStandard: "भाषा शिक्षण (R1)",
        hpcCredits70: "४.२",
        ncfLevel: "१.०",
        creditPoints: "४.२",
      },
      {
        srNo: "२",
        subjectId: "languageR2",
        learningStandard: "भाषा शिक्षण (R2)",
        hpcCredits70: "४.४",
        ncfLevel: "१.०",
        creditPoints: "४.४",
      },
      {
        srNo: "३",
        subjectId: "mathematics",
        learningStandard: "गणित शिक्षण",
        hpcCredits70: "४.३",
        ncfLevel: "१.०",
        creditPoints: "४.३",
      },
      {
        srNo: "४",
        subjectId: "worldAroundUs",
        learningStandard: "आपल्या भोवतालचे जग",
        hpcCredits70: "४.६",
        ncfLevel: "१.०",
        creditPoints: "४.६",
      },
      {
        srNo: "५",
        subjectId: "artEducation",
        learningStandard: "कला शिक्षण",
        hpcCredits70: "२.३",
        ncfLevel: "१.०",
        creditPoints: "२.३",
      },
      {
        srNo: "६",
        subjectId: "physicalEducation",
        learningStandard: "शारीरिक शिक्षण व कल्याण",
        hpcCredits70: "२.३",
        ncfLevel: "१.०",
        creditPoints: "२.३",
      },
    ],
  },
  6: {
    classNumber: 6,
    stageId: "middle",
    stageTitle: "Middle Stage",
    stageMarathiTitle: "मध्यवर्ती स्तर",
    classTitle: "Class 6",
    classMarathiShort: "सहावी",
    classMarathiTitle: "इयत्ता ६ वी",
    rubricStatus: "pending",
    rubricPendingMessage:
      "Class 6 subject-specific rubric descriptors are pending official Class 6 reference verification (not copied from Class 3). You can configure Class 6 rubric descriptors, competencies, and outcomes below.",
    creditStatus: "pending",
    creditPendingMessage:
      "Class 6 NCF credit values are not present in the Preparatory Stage Class 3 reference PDF. Credit columns remain pending verification rather than copying Class 3–5 values.",
    subjects: HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => ({
      ...subject,
      rubric: null,
    })),
    stageCreditReference: null,
    subjectCreditTable: HPC_COMMON_SUBJECT_DEFINITIONS.map((subject, idx) => ({
      srNo: ["१", "२", "३", "४", "५", "६"][idx],
      subjectId: subject.id,
      learningStandard: subject.marathiTitle,
      hpcCredits70: "प्रलंबित (Pending)",
      ncfLevel: "प्रलंबित (Pending)",
      creditPoints: "प्रलंबित (Pending)",
    })),
  },
};

export const getHpcClassAcademicConfig = (classNumber) => {
  const num = Number(classNumber);
  return HPC_CLASS_ACADEMIC_CONFIGS[num] || null;
};

export const HPC_CLASS3_STAGE_CREDIT_REFERENCE =
  HPC_CLASS_ACADEMIC_CONFIGS[3].stageCreditReference;
export const HPC_CLASS3_SUBJECT_CREDIT_TABLE =
  HPC_CLASS_ACADEMIC_CONFIGS[3].subjectCreditTable;

export const HPC_COMMON_PROFILE_SECTIONS = [
  {
    id: "studentIntroduction",
    name: "Student Introduction",
    marathiName: "विद्यार्थी परिचय पत्र",
    defaultPageId: "student-introduction",
  },
  {
    id: "generalInformation",
    name: "General Student Information",
    marathiName: "विद्यार्थी सर्वसाधारण माहिती",
    defaultPageId: "general-information",
  },
  {
    id: "aboutMe",
    name: "About Me",
    marathiName: "माझ्याबद्दलच्या गोष्टी",
    defaultPageId: "about-me",
  },
  {
    id: "selfAndPeerFeedback",
    name: "Student Self-Assessment and Peer Feedback",
    marathiName: "मला शाळेत कसे वाटते ?, सहाध्यायी अभिप्राय व पालक प्रश्नावली",
    defaultPageId: "self-and-peer-feedback",
  },
  ...HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => ({
    id: subject.sectionId,
    name: subject.title,
    marathiName: subject.marathiTitle,
    defaultPageId: `${subject.id}-term-1`,
  })),
  {
    id: "academicYearSummary",
    name: "Academic Year Summary",
    marathiName: "शैक्षणिक वर्षाचा सारांश",
    defaultPageId: "academic-year-summary",
  },
  {
    id: "ncfCredits",
    name: "HPC Credit and Reference Information",
    marathiName: "HPC द्वारे मिळवलेले श्रेयांक (NCFF)",
    defaultPageId: "ncf-credits",
  },
];

export const HPC_COMMON_PAGE_DEFINITIONS = [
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
    id: "about-me",
    sectionId: "aboutMe",
    type: "aboutMe",
    title: "About Me",
    marathiTitle: "भाग अ (२) — माझ्याबद्दलच्या गोष्टी",
    pdfPages: "Page 3",
  },
  {
    id: "self-and-peer-feedback",
    sectionId: "selfAndPeerFeedback",
    type: "selfAndPeerFeedback",
    title: "Student Self-Assessment, Peer Feedback & Parent Questionnaire",
    marathiTitle:
      "भाग अ (३) — मला शाळेत कसे वाटते ?, सहाध्यायी अभिप्राय व पालक प्रश्नावली",
    pdfPages: "Pages 4–6",
  },
  ...HPC_COMMON_SUBJECT_DEFINITIONS.flatMap((subject, subjectIndex) =>
    ["term-1", "term-2"].map((term, termIndex) => {
      const startPdfPage = 7 + subjectIndex * 4 + termIndex * 2;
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
        pdfPages: `Pages ${startPdfPage}–${startPdfPage + 1}`,
      };
    })
  ),
  {
    id: "academic-year-summary",
    sectionId: "academicYearSummary",
    type: "summary",
    title: "Academic Year Summary",
    marathiTitle: "भाग क — शैक्षणिक वर्षाचा सारांश",
    pdfPages: "Pages 31–33",
  },
  {
    id: "ncf-credits",
    sectionId: "ncfCredits",
    type: "credits",
    title: "HPC Credit and Reference Information",
    marathiTitle: "HPC द्वारे मिळवलेले श्रेयांक — राष्ट्रीय श्रेयांक आराखडा (NCFF)",
    pdfPages: "Page 34",
  },
];

const makeBlankRubric = () => ({
  awareness: { beginner: "", proficient: "", advanced: "" },
  sensitivity: { beginner: "", proficient: "", advanced: "" },
  creativity: { beginner: "", proficient: "", advanced: "" },
});

const makeBlankSubjectFramework = () => ({
  curricularGoals: "",
  competencies: "",
  learningOutcomes: "",
  activities: "",
  assessmentMethod: "",
  responseOptionsNote: "",
  customRubric: makeBlankRubric(),
});

export const createBlankHpcCommonTemplate = (classNumber = 3) => ({
  schemaVersion: 1,
  classNumber: Number(classNumber),
  subjects: Object.fromEntries(
    HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => [
      subject.id,
      {
        "term-1": makeBlankSubjectFramework(),
        "term-2": makeBlankSubjectFramework(),
      },
    ])
  ),
});

const normalizeRubric = (raw, subjectTitle, classNumber) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return makeBlankRubric();
  }
  const normalized = makeBlankRubric();
  HPC_COMMON_CAPABILITIES.forEach(({ id: capId }) => {
    const capObj = raw[capId] || {};
    if (typeof capObj !== "object" || Array.isArray(capObj)) {
      throw new Error(
        `The Class ${classNumber} ${subjectTitle} rubric configuration is invalid.`
      );
    }
    HPC_COMMON_LEVELS.forEach(({ id: levelId }) => {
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
  if (raw === undefined || raw === null) return makeBlankSubjectFramework();
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error(
      `The Class ${classNumber} ${subjectTitle} configuration is invalid.`
    );
  }
  const fields = [
    "curricularGoals",
    "competencies",
    "learningOutcomes",
    "activities",
    "assessmentMethod",
    "responseOptionsNote",
  ];
  const next = {};
  fields.forEach((field) => {
    const val = raw[field];
    if (val !== undefined && typeof val !== "string") {
      throw new Error(
        `The Class ${classNumber} ${subjectTitle} configuration is invalid.`
      );
    }
    next[field] = val || "";
  });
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
  const defaults = createBlankHpcCommonTemplate(classNumber);
  const subjects = Object.fromEntries(
    HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => {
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

export const getHpcCommonTemplateKey = (
  udiseNumber,
  academicYear,
  classNumber = 3
) => {
  const schoolId = String(udiseNumber || "").trim();
  const yearId = String(academicYear || "").trim();
  const cls = Number(classNumber);
  if (!schoolId || !yearId || !isHpcCommonFormatClass(cls)) {
    throw new Error(
      "A school UDISE number, academic year, and valid class (3–6) are required for the assessment configuration."
    );
  }
  if (cls === 3) {
    return `${HPC_CLASS3_TEMPLATE_KEY_PREFIX}:${schoolId}:${yearId}:3`;
  }
  return `${HPC_COMMON_TEMPLATE_KEY_PREFIX}:${schoolId}:${yearId}:${cls}`;
};

export const getHpcCommonTemplate = (
  udiseNumber,
  academicYear,
  classNumber = 3
) => {
  const raw = localStorage.getItem(
    getHpcCommonTemplateKey(udiseNumber, academicYear, classNumber)
  );
  if (!raw) return createBlankHpcCommonTemplate(classNumber);
  return normalizeTemplate(JSON.parse(raw), classNumber);
};

export const saveHpcCommonTemplate = (
  udiseNumber,
  academicYear,
  classNumber,
  template
) => {
  const key = getHpcCommonTemplateKey(udiseNumber, academicYear, classNumber);
  const merged = normalizeTemplate(template, classNumber);
  localStorage.setItem(key, JSON.stringify(merged));
  return merged;
};

export const getHpcCommonPage = (pageId) =>
  HPC_COMMON_PAGE_DEFINITIONS.find((page) => page.id === pageId) || null;

export const getHpcCommonSubject = (subjectId, classNumber = 3) => {
  const config = getHpcClassAcademicConfig(classNumber);
  return (
    config?.subjects?.find((subject) => subject.id === subjectId) ||
    HPC_COMMON_SUBJECT_DEFINITIONS.find((subject) => subject.id === subjectId) ||
    null
  );
};

export const getEffectiveSubjectRubric = (subject, sessionTemplate) => {
  const base = subject?.rubric || null;
  const custom = sessionTemplate?.customRubric || {};
  return Object.fromEntries(
    HPC_COMMON_CAPABILITIES.map(({ id: capId }) => [
      capId,
      Object.fromEntries(
        HPC_COMMON_LEVELS.map(({ id: levelId }) => [
          levelId,
          custom?.[capId]?.[levelId] || base?.[capId]?.[levelId] || "",
        ])
      ),
    ])
  );
};

export const getCommonStoredPages = (record) =>
  record?.sections?.commonHpc?.pages ||
  record?.sections?.class3Hpc?.pages ||
  {};

export const getCommonStoredPageStatuses = (record) =>
  record?.commonPageStatuses || record?.class3PageStatuses || {};

const getPageData = (record, pageId) => getCommonStoredPages(record)[pageId] || {};

export const calculateAttendanceTotals = (attendance = {}) => {
  let totalWorking = 0;
  let totalPresent = 0;
  let recordedMonths = 0;
  const byMonth = {};

  HPC_COMMON_MONTHS.forEach(({ id }) => {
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

export const getHpcCommonSubjectSummary = (record, subjectId) => {
  const distribution = { beginner: 0, proficient: 0, advanced: 0 };
  const sessions = {};

  ["term-1", "term-2"].forEach((term) => {
    const pageData = getPageData(record, `${subjectId}-${term}`);
    const ratings = pageData.capabilityRatings || {};
    sessions[term] = {
      awareness: ratings.awareness || "",
      sensitivity: ratings.sensitivity || "",
      creativity: ratings.creativity || "",
      observations: pageData.observations || "",
      challenges: pageData.challenges || "",
      solutions: pageData.solutions || "",
    };
    HPC_COMMON_CAPABILITIES.forEach(({ id }) => {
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

export const getHpcCommonOverallDistribution = (record) => {
  const byCapability = Object.fromEntries(
    HPC_COMMON_CAPABILITIES.map(({ id }) => [
      id,
      { beginner: 0, proficient: 0, advanced: 0, total: 0 },
    ])
  );
  const overall = { beginner: 0, proficient: 0, advanced: 0, total: 0 };

  HPC_COMMON_SUBJECT_DEFINITIONS.forEach((subject) => {
    ["term-1", "term-2"].forEach((term) => {
      const ratings =
        getPageData(record, `${subject.id}-${term}`).capabilityRatings || {};
      HPC_COMMON_CAPABILITIES.forEach(({ id }) => {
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

export const isHpcCommonPageComplete = (page, data) => {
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
    const validMonths = HPC_COMMON_MONTHS.filter(({ id }) => {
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
    const invalidMonth = HPC_COMMON_MONTHS.some(({ id }) => {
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

  if (page.type === "aboutMe") {
    return (
      isNonEmpty(data.myName) &&
      isNonEmpty(data.goodAt) &&
      isNonEmpty(data.notSoGoodAt) &&
      isNonEmpty(data.wantToImprove) &&
      isNonEmpty(data.likeMost) &&
      isNonEmpty(data.dislikeMost)
    );
  }

  if (page.type === "selfAndPeerFeedback") {
    const validFourScale = new Set(HPC_COMMON_FOUR_SCALE.map((o) => o.id));
    const selfOk = HPC_COMMON_SCHOOL_FEELING_QUESTIONS.every((q) =>
      validFourScale.has(data.schoolFeeling?.[q.id])
    );
    const peer1Ok =
      isNonEmpty(data.peer1?.friendName) &&
      HPC_COMMON_PEER_FEEDBACK_QUESTIONS.every((q) =>
        validFourScale.has(data.peer1?.responses?.[q.id])
      );
    const peer2Ok =
      isNonEmpty(data.peer2?.friendName) &&
      HPC_COMMON_PEER_FEEDBACK_QUESTIONS.every((q) =>
        validFourScale.has(data.peer2?.responses?.[q.id])
      );
    const parentOk = HPC_COMMON_PARENT_QUESTIONS.every((q) =>
      validFourScale.has(data.parentQuestionnaire?.[q.id])
    );
    return selfOk && peer1Ok && peer2Ok && parentOk;
  }

  if (page.type === "subjectAssessment") {
    const validLevels = new Set(HPC_COMMON_LEVELS.map((l) => l.id));
    const validSelf = new Set(HPC_COMMON_SUBJECT_SELF_SCALE.map((s) => s.id));
    const ratingsOk = HPC_COMMON_CAPABILITIES.every((cap) =>
      validLevels.has(data.capabilityRatings?.[cap.id])
    );
    const selfOk = HPC_COMMON_SUBJECT_SELF_QUESTIONS.every((q) =>
      validSelf.has(data.selfAssessment?.[q.id])
    );
    return ratingsOk && selfOk;
  }

  if (page.type === "summary") {
    const validLevels = new Set(HPC_COMMON_LEVELS.map((l) => l.id));
    const allSubjectsRecorded = HPC_COMMON_SUBJECT_DEFINITIONS.every(
      (subject) => {
        const savedSummary = data.subjects?.[subject.id]?.capabilityLevels || {};
        return HPC_COMMON_CAPABILITIES.every((cap) =>
          validLevels.has(savedSummary[cap.id])
        );
      }
    );
    const overallOk = HPC_COMMON_CAPABILITIES.every((cap) =>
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

export const getHpcCommonPageStatus = (record, pageId) => {
  const status = getCommonStoredPageStatuses(record)[pageId];
  if (status === "Completed" || status === "In Progress") return status;
  return "Pending";
};

export const getHpcCommonProfileStatuses = (record) => {
  const sectionPageIds = {
    studentIntroduction: ["student-introduction"],
    generalInformation: ["general-information"],
    aboutMe: ["about-me"],
    selfAndPeerFeedback: ["self-and-peer-feedback"],
    ...Object.fromEntries(
      HPC_COMMON_SUBJECT_DEFINITIONS.map((subject) => [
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
        getHpcCommonPageStatus(record, pageId)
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

export const isHpcCommonOverallInfoComplete = (record) => {
  if (!record || typeof record !== "object") return false;
  if (record.completed === true || record.status === "Completed") return true;
  const pageStatuses = getCommonStoredPageStatuses(record);
  return HPC_COMMON_PAGE_DEFINITIONS.filter(
    (page) => page.id !== "ncf-credits"
  ).every((page) => pageStatuses[page.id] === "Completed");
};

export const buildHpcCommonPages = (record, template, classNumber = 3) => {
  const classConfig = getHpcClassAcademicConfig(classNumber);
  return HPC_COMMON_PAGE_DEFINITIONS.map((page, index) => {
    const content = getPageData(record, page.id);
    const subject =
      page.type === "subjectAssessment"
        ? getHpcCommonSubject(page.subjectId, classNumber)
        : null;
    const sessionTemplate = subject
      ? template?.subjects?.[subject.id]?.[page.term] ||
        makeBlankSubjectFramework()
      : null;
    const subjectFramework = subject
      ? {
          ...sessionTemplate,
          ...(content.framework || {}),
        }
      : null;
    const effectiveRubric = subject
      ? getEffectiveSubjectRubric(subject, sessionTemplate)
      : null;

    const summary =
      page.type === "summary"
        ? {
            subjects: (classConfig?.subjects || HPC_COMMON_SUBJECT_DEFINITIONS).map(
              (subj) => ({
                ...subj,
                ...getHpcCommonSubjectSummary(record, subj.id),
              })
            ),
            overall: getHpcCommonOverallDistribution(record),
          }
        : null;

    return {
      ...page,
      content,
      subject,
      subjectFramework,
      effectiveRubric,
      summary,
      status: getHpcCommonPageStatus(record, page.id),
      pageNumber: index + 1,
      pageCount: HPC_COMMON_PAGE_COUNT,
    };
  });
};
