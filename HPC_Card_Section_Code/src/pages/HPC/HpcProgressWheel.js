import React from "react";
import { HPC_SECONDARY_CAPABILITIES } from "./hpcClass7To10Config";

const LEVEL_RANK = { beginner: 1, proficient: 2, advanced: 3 };
const LEVEL_MARATHI = {
  beginner: "प्रारंभिक",
  proficient: "प्रवीण",
  advanced: "प्रगत",
};

const SECTOR_ORDER = [
  // Green (top-right, 0 to 120 deg clockwise from 12 o'clock): Awareness
  { capId: "awareness", evaluator: "teacher", evalLabel: "शिक्षक", startDeg: 0, endDeg: 40 },
  { capId: "awareness", evaluator: "student", evalLabel: "विद्यार्थी", startDeg: 40, endDeg: 80 },
  { capId: "awareness", evaluator: "peer", evalLabel: "सहाध्यायी", startDeg: 80, endDeg: 120 },
  // Blue (bottom, 120 to 240 deg): Sensitivity
  { capId: "sensitivity", evaluator: "teacher", evalLabel: "शिक्षक", startDeg: 120, endDeg: 160 },
  { capId: "sensitivity", evaluator: "student", evalLabel: "विद्यार्थी", startDeg: 160, endDeg: 200 },
  { capId: "sensitivity", evaluator: "peer", evalLabel: "सहाध्यायी", startDeg: 200, endDeg: 240 },
  // Crimson (top-left, 240 to 360 deg): Creativity
  { capId: "creativity", evaluator: "teacher", evalLabel: "शिक्षक", startDeg: 240, endDeg: 280 },
  { capId: "creativity", evaluator: "student", evalLabel: "विद्यार्थी", startDeg: 280, endDeg: 320 },
  { capId: "creativity", evaluator: "peer", evalLabel: "सहाध्यायी", startDeg: 320, endDeg: 360 },
];

const CX = 180;
const CY = 180;
const RING_RADII = [
  { level: "beginner", label: "प्रारंभिक", rIn: 46, rOut: 80 },
  { level: "proficient", label: "प्रवीण", rIn: 80, rOut: 114 },
  { level: "advanced", label: "प्रगत", rIn: 114, rOut: 148 },
];
const OUTER_LABEL_RING = { rIn: 148, rOut: 170 };

const polarToCartesian = (cx, cy, radius, angleDeg) => {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
};

const describeAnnularSector = (cx, cy, rIn, rOut, startDeg, endDeg) => {
  const p1 = polarToCartesian(cx, cy, rOut, startDeg);
  const p2 = polarToCartesian(cx, cy, rOut, endDeg);
  const p3 = polarToCartesian(cx, cy, rIn, endDeg);
  const p4 = polarToCartesian(cx, cy, rIn, startDeg);
  const largeArc = endDeg - startDeg <= 180 ? "0" : "1";
  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOut} ${rOut} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rIn} ${rIn} 0 ${largeArc} 0 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    "Z",
  ].join(" ");
};

const HpcProgressWheel = ({
  levelsByCapability = {},
  studentScores = {},
  peerScores = {},
  compact = false,
  subjectTitle = "",
}) => {
  const capById = Object.fromEntries(
    HPC_SECONDARY_CAPABILITIES.map((c) => [c.id, c])
  );

  const getRingFill = (cap, savedRank, ringRank) => {
    if (!savedRank || ringRank > savedRank) return "#ffffff";
    if (ringRank === 1) return cap.lightColor;
    if (ringRank === 2) return cap.midColor;
    return cap.color;
  };

  return (
    <div className={`hpc-sec-wheel-layout${compact ? " compact" : ""}`}>
      <div className="hpc-sec-wheel-svg-wrap">
        <svg
          viewBox="0 0 360 360"
          className="hpc-sec-wheel-svg"
          role="img"
          aria-label={`विद्यार्थ्याचे प्रगती चक्र${subjectTitle ? ` - ${subjectTitle}` : ""}`}
        >
          {SECTOR_ORDER.map((sector) => {
            const cap = capById[sector.capId];
            const savedLevel =
              levelsByCapability?.[sector.capId]?.[sector.evaluator] || "";
            const savedRank = LEVEL_RANK[savedLevel] || 0;
            const midAngle = (sector.startDeg + sector.endDeg) / 2;

            return (
              <g key={`${sector.capId}-${sector.evaluator}`}>
                {RING_RADII.map((ring, idx) => {
                  const ringRank = idx + 1;
                  const fill = getRingFill(cap, savedRank, ringRank);
                  const pos = polarToCartesian(
                    CX,
                    CY,
                    (ring.rIn + ring.rOut) / 2,
                    midAngle
                  );
                  const active = savedRank >= ringRank;
                  return (
                    <g key={ring.level}>
                      <path
                        d={describeAnnularSector(
                          CX,
                          CY,
                          ring.rIn,
                          ring.rOut,
                          sector.startDeg,
                          sector.endDeg
                        )}
                        fill={fill}
                        stroke={cap.color}
                        strokeWidth="1.2"
                        data-sector={`${sector.capId}-${sector.evaluator}-${ring.level}`}
                        data-active={active ? "true" : "false"}
                      />
                      <text
                        x={pos.x}
                        y={pos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fontSize="7.2"
                        fontWeight={active ? "700" : "500"}
                        fill={active && ringRank === 3 ? "#ffffff" : "#223446"}
                      >
                        {ring.label}
                      </text>
                    </g>
                  );
                })}

                <path
                  d={describeAnnularSector(
                    CX,
                    CY,
                    OUTER_LABEL_RING.rIn,
                    OUTER_LABEL_RING.rOut,
                    sector.startDeg,
                    sector.endDeg
                  )}
                  fill={cap.color}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
                {(() => {
                  const labelPos = polarToCartesian(
                    CX,
                    CY,
                    (OUTER_LABEL_RING.rIn + OUTER_LABEL_RING.rOut) / 2,
                    midAngle
                  );
                  return (
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="8.3"
                      fontWeight="700"
                      fill="#ffffff"
                    >
                      {sector.evalLabel}
                    </text>
                  );
                })()}
              </g>
            );
          })}

          <circle
            cx={CX}
            cy={CY}
            r="46"
            fill="#ffffff"
            stroke="#5a6b7c"
            strokeWidth="1.6"
          />
          <text
            x={CX}
            y={CY - 7}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="11.5"
            fontWeight="800"
            fill="#1f2d3d"
          >
            प्रगती
          </text>
          <text
            x={CX}
            y={CY + 9}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="11.5"
            fontWeight="800"
            fill="#1f2d3d"
          >
            पातळी
          </text>
        </svg>
      </div>

      <div className="hpc-sec-wheel-legend">
        <h4>सूची</h4>
        <table className="hpc-sec-suchi-table">
          <thead>
            <tr>
              <th>क्षमता (रंग)</th>
              <th>शिक्षक</th>
              <th>विद्यार्थी</th>
              <th>सहाध्यायी</th>
            </tr>
          </thead>
          <tbody>
            {HPC_SECONDARY_CAPABILITIES.map((cap) => {
              const row = levelsByCapability?.[cap.id] || {};
              const sCount = studentScores?.[cap.id]?.count;
              const pCount = peerScores?.[cap.id]?.count;
              return (
                <tr key={cap.id}>
                  <td>
                    <span
                      className="hpc-sec-suchi-swatch"
                      style={{ backgroundColor: cap.color }}
                    />
                    {cap.marathiTitle}
                  </td>
                  <td>{LEVEL_MARATHI[row.teacher] || "—"}</td>
                  <td>
                    {LEVEL_MARATHI[row.student] || "—"}
                    {typeof sCount === "number" ? ` (${sCount}/6)` : ""}
                  </td>
                  <td>
                    {LEVEL_MARATHI[row.peer] || "—"}
                    {typeof pCount === "number" ? ` (${pCount}/6)` : ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="hpc-sec-suchi-scale-note">
          <span>प्रारंभिक (०, १, २)</span> · <span>प्रवीण (३, ४)</span> ·{" "}
          <span>प्रगत (५, ६)</span>
        </div>
      </div>
    </div>
  );
};

export default HpcProgressWheel;
