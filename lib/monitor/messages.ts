import { valuePerKwh } from "./analyse";
import { dayMonth, fullDate, pounds, units } from "./format";
import type { Analysis, Fault, FaultKind, SiteData } from "./types";

export const CAUSES: Record<FaultKind, string> = {
  dead: "Likely causes: a failed connector, blown fuse, faulty isolator or damaged cable. It needs testing on site.",
  inverter: "Likely causes: an inverter fault, a tripped breaker or an isolator left off. Check the inverter display and AC supply first.",
  weak: "Likely causes: new shading, dirt, a failing panel or a poor connection. Compare with photos from when it was installed.",
  stopped: "Likely causes: a tripped main breaker, a grid protection trip or loss of supply. Check this one today.",
  offline: "The panels may still be working. Check the site's broadband, the data logger and the portal login.",
  low: "This circuit has been lower for the whole period, so it may have fewer panels or a different roof angle. Check the design drawing.",
};

function request(f: Fault): string {
  const on = fullDate(f.since);
  switch (f.kind) {
    case "dead": return `Circuit ${f.name} has shown no output since ${on}, while the others are working. Please test open-circuit voltage and insulation resistance, and inspect the connectors, fuse, DC isolator and cable run.`;
    case "inverter": return `Inverter ${f.name} has shown no output since ${on}, while the others are working. Please check its AC supply, breaker, isolators and fault log.`;
    case "weak": return `Circuit ${f.name} has been running below the others since ${on}. Please check for shading, dirt, damaged panels and poor connections, and take an IV curve test if you can.`;
    case "stopped": return `The whole system has shown no output since ${on}. Please check the main breaker, G98/G99 protection and AC supply.`;
    case "offline": return `The site has sent no data since ${on}. Please check the data logger and its network connection, and confirm that the system is generating.`;
    case "low": return `Circuit ${f.name} runs lower than the others. Please confirm how many panels it has, and which way they face.`;
  }
}
export const installerMessage = (s: SiteData, f: Fault) =>
  `Hello,\n\nSite: ${s.name} (${s.kwp} kWp, ${s.brand})\n\n${request(f)}\n\nPlease tell us when you can attend, whether this is covered by warranty, and send the test results with your report.\n\nThanks`;

export function customerUpdate(s: SiteData, a: Analysis, open: Fault[]): string {
  const list = open.map((f) => `- ${f.title}${f.kind === "low" ? "" : `, since ${dayMonth(f.since)}`}${f.cost ? `. Lost so far: about ${pounds(f.cost, 0)}` : ""}`).join("\n");
  const body = open.length
    ? `We found ${open.length === 1 ? "a problem" : `${open.length} problems`}:\n\n${list}\n\nWe recommend asking your installer to look at this soon. We can send them the details for you.`
    : "Every circuit is keeping up with the others, so there is nothing you need to do.";
  return `Hello,\n\nHere is your solar check for ${dayMonth(s.days[0])} to ${fullDate(s.days.at(-1)!)}.\n\nYour panels produced ${units(a.madeKwh)}, worth about ${pounds(a.madeKwh * valuePerKwh(s), 0)}. ${body}\n\nPlease keep staff away from the panels and cabling. Solar cables stay live in daylight.\n\nBrightbox Efficiency`;
}
