import * as d3 from "d3"

export type Topic = {
  label: string
  description: string
}

// Ten topics refined from the HumAID dataset's annotation schema, per dataset paper.
export const TOPICS: Topic[] = [
  {
    label: "Information and advice",
    description:
      "Messages asking for or sharing disaster information and asking or providing advice for others.",
  },
  {
    label: "Sympathy and support",
    description: "Messages expressing emotional support, prayers, or well wishes.",
  },
  {
    label: "Requests or urgent needs",
    description: "Messages requesting urgent help, assistance, or expressing a critical need.",
  },
  {
    label: "Displaced people and evacuations",
    description:
      "Messages reporting on people displaced from their homes or updates about evacuation statuses.",
  },
  {
    label: "Injured or dead people",
    description: "Messages reporting individuals who are injured or dead due to the disaster.",
  },
  {
    label: "Missing or found people",
    description: "Messages reporting individuals who are missing or have been found during a disaster.",
  },
  {
    label: "Damages and disruptions",
    description:
      "Messages reporting damages to infrastructures or facilities, as well as disruptions such as power outages, road closures, or business shutdowns.",
  },
  {
    label: "Rescue, volunteering, or donation effort",
    description:
      "Messages offering help or services, including rescue support, volunteer work, and offering or requesting donations of money, goods, or supplies.",
  },
  {
    label: "Pets and animals",
    description:
      "Messages about pets and animals, e.g., lost or found pets, animals in need of rescue, or updates on the condition and safety of animals.",
  },
  {
    label: "Other",
    description: "Messages that do not fit into the above categories.",
  },
]

// `message_topic` values in the dataset that map into the ten above per the paper.
const ALIASES: Record<string, string> = {
  "caution and advice": "Information and advice",
}

const BY_LOWER_LABEL = new Map(TOPICS.map((t) => [t.label.toLowerCase(), t.label]))

/** Map a raw `message_topic` value onto one of the ten canonical topics, defaulting to "Other". */
export function normalizeTopic(raw: string | null | undefined): string {
  if (!raw) return "Other"
  const key = raw.trim().toLowerCase()
  return BY_LOWER_LABEL.get(key) ?? ALIASES[key] ?? "Other"
}

// Ten colors
const PALETTE = d3.schemeTableau10

export const topicColor = d3
  .scaleOrdinal<string, string>()
  .domain(TOPICS.map((t) => t.label))
  .range(PALETTE)
  .unknown(PALETTE[PALETTE.length - 1])
