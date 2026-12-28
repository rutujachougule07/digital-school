import React from "react";
import { Link } from "react-router-dom";
import {
  Assessment,
  CardMembership,
  MonitorHeart,
  Restaurant,
  Inventory,
  ProductionQuantityLimits,
  ListAlt,
  MoveToInbox,
  CalendarMonth,
  Receipt,
  Lock,
} from "@mui/icons-material";
import "./MdmWorkspace.css";

const operations = [
  { path: "/praman", label: "Quantity", marathiLabel: "आहार प्रमाण", description: "Set monthly grain and ingredient quantities.", marathiDescription: "मासिक धान्य आणि साहित्य प्रमाण ठरवा.", icon: ProductionQuantityLimits },
  { path: "/menu", label: "Menu", marathiLabel: "आहार मेनू", description: "Prepare the MDM menu by class and period.", marathiDescription: "वर्ग आणि कालावधी नुसार MDM मेनू तयार करा.", icon: ListAlt },
  { path: "/aavaksatha", label: "Incoming Entry", marathiLabel: "आवक नोंद", description: "Record stock received by the school.", marathiDescription: "शाळेला मिळालेला साठा नोंदवा.", icon: MoveToInbox },
  { path: "/dainandin", label: "Daily Register", marathiLabel: "दैनंदिन नोंदवही", description: "Record daily meal distribution and usage.", marathiDescription: "दैनंदिन आहार वाटप आणि वापर नोंदवा.", icon: CalendarMonth },
  { path: "/sadhyachasatha", label: "Current Stock", marathiLabel: "सध्याचा साठा", description: "Review opening, incoming and remaining stock.", marathiDescription: "उघडणे, आवक आणि शिल्लक साठा तपासा.", icon: Inventory },
  { path: "/magani", label: "Demand", marathiLabel: "मागणी", description: "Prepare and review MDM stock demand.", marathiDescription: "MDM साठ्याची मागणी तयार करा आणि तपासा.", icon: Receipt },
];

const reports = [
  {
    path: "/eggandbananaReport",
    label: "Egg/Banana Report",
    marathiLabel: "अंडी/केळी अहवाल",
    description: "Review egg and banana distribution records.",
    marathiDescription: "अंडी आणि केळी वाटपाच्या नोंदी तपासा.",
    icon: Assessment,
  },
  {
    path: "/chavreport",
    label: "Taste Report",
    marathiLabel: "चव अहवाल",
    description: "Review meal taste feedback records.",
    marathiDescription: "आहाराच्या चव अभिप्रायाच्या नोंदी तपासा.",
    icon: Restaurant,
  },
  {
    path: "/BMIReport",
    label: "BMI Report",
    marathiLabel: "BMI अहवाल",
    description: "View student BMI calculations and records.",
    marathiDescription: "विद्यार्थ्यांची BMI गणना आणि नोंदी पहा.",
    icon: MonitorHeart,
  },
  {
    path: "/certificate",
    label: "Certificate",
    marathiLabel: "प्रमाणपत्र",
    description: "Create and print MDM certificates.",
    marathiDescription: "MDM प्रमाणपत्रे तयार करा आणि प्रिंट करा.",
    icon: CardMembership,
  },
];

const MdmReports = () => {
  const language = localStorage.getItem("language") || "English";
  const availableOperations = operations;
  const availableReports = reports;
  const allSections = [...availableOperations, ...availableReports];

  return (
    <main className="main-content-of-page mdm-workspace">
      <div className="mdm-breadcrumb">
        <span>{language === "English" ? "Module directory" : "मॉड्यूल निर्देशिका"}</span>
        <b>/</b>
        <span>{language === "English" ? "Operations" : "कामकाज"}</span>
      </div>

      <header className="mdm-workspace-header">
        <span className="mdm-workspace-icon"><Restaurant /></span>
        <div>
          <span className="mdm-kicker">{language === "English" ? "OPERATIONS WORKSPACE" : "कामकाज कार्यक्षेत्र"}</span>
          <h1>MDM<span>.</span></h1>
          {language === "English"
            ? "Organize daily meal-program records and period summaries."
            : "दैनंदिन पोषण आहार नोंदी आणि कालावधी सारांश व्यवस्थित करा."}
        </div>
        <span className="mdm-ready">
          <span /> {language === "English" ? "Structure ready" : "रचना तयार"}
        </span>
      </header>

      <div className="mdm-workspace-grid">
        <section className="mdm-panel mdm-overview">
          <div className="mdm-panel-heading">
            <div>
              <span>{language === "English" ? "WORKSPACE OVERVIEW" : "कार्यक्षेत्र आढावा"}</span>
              <h2>{language === "English" ? "Designed around your workflow" : "तुमच्या कामकाजानुसार तयार"}</h2>
            </div>
            <b>{language === "English" ? "FOUNDATION" : "पायाभूत"}</b>
          </div>
          <p className="mdm-panel-description">
            {language === "English"
              ? "This workspace structure is ready for school-specific forms, records, and reporting. Data storage and live actions are connected to this page."
              : "हे कार्यक्षेत्र शाळा-विशिष्ट फॉर्म, नोंदी आणि अहवालांसाठी तयार आहे. डेटा संग्रह आणि थेट क्रिया या पृष्ठाशी जोडलेले आहेत."}
          </p>

          {allSections.length ? (
            <div className="mdm-step-grid" aria-label="MDM sections">
              {allSections.map((item, index) => {
                const Icon = item.icon;
                return (
                  <Link className="mdm-step" to={item.path} key={item.path}>
                    <span className="mdm-step-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="mdm-step-icon"><Icon /></span>
                    <strong>{language === "English" ? item.label : item.marathiLabel}</strong>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="mdm-data-status">
              <Lock />
              <div>
                <strong>{language === "English" ? "No MDM actions are enabled" : "कोणतीही MDM क्रिया सक्षम नाही"}</strong>
                <span>{language === "English" ? "Ask the administrator to enable MDM sections." : "MDM विभाग सक्षम करण्यासाठी प्रशासकाला सांगा."}</span>
              </div>
            </div>
          )}
        </section>

        <aside className="mdm-side">
          <section className="mdm-panel mdm-planned">
            <span>{language === "English" ? "PLANNED AREAS" : "नियोजित विभाग"}</span>
            <h2>{language === "English" ? "Inside this workspace" : "या कार्यक्षेत्रामध्ये"}</h2>
            <div className="mdm-link-list">
              {availableOperations.slice(0, 3).map((item) => (
                <Link to={item.path} key={item.path}>
                  <i /> <b>{language === "English" ? item.label : item.marathiLabel}</b><em>&nearr;</em>
                </Link>
              ))}
              {!availableOperations.length && (
                <div className="mdm-link-placeholder">
                  <i /> <b>{language === "English" ? "Daily records" : "दैनंदिन नोंदी"}</b>
                </div>
              )}
            </div>
          </section>

          <section className="mdm-panel mdm-foundation">
            <span className="mdm-foundation-icon">?</span>
            <div>
              <h3>{language === "English" ? "Building the foundation" : "पायाभूत रचना तयार होत आहे"}</h3>
              <p>{language === "English"
                ? "Pages and data workflows for the module are connected in this implementation."
                : "या मॉड्यूलच्या पृष्ठे आणि डेटा कामकाज या आवृत्तीत जोडलेली आहेत."}</p>
            </div>
          </section>

          <Link className="mdm-explore" to="/home">
            {language === "English" ? "Explore another module" : "दुसरे मॉड्यूल पहा"} <b>&nearr;</b>
          </Link>
        </aside>
      </div>
    </main>
  );
};

export default MdmReports;
