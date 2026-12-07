import { useState } from "react";
import { ArrowUpRight, FileText, X } from "lucide-react";

const CV_PDF_PATH = "/assets/aistudio/_CV_Ines_MANGUI-_e8280200.pdf";

interface DossierSectionProps {
  onAskLili: (prompt: string, languageCode?: string) => void;
}

const EXPERIENCE_ITEMS = [
  {
    period: "2024 · 2 Months",
    role: "Charter Broker Internship",
    company: "G-Yachts Monaco",
    details: [
      "Website creation in collaboration with web developers",
      "Yacht selection for charter via Yachtfolio & MYBA charter agreement drafting",
      "Commercial proposals, market analysis, custom client itineraries & Monaco Yacht Show 2024 organization",
    ],
  },
  {
    period: "2023 · 3 Months",
    role: "Real Estate Internship",
    company: "Agence Nouvelle Monaco",
    details: [
      "Rental property management from private viewings to lease signing",
      "Luxury residential and commercial property valuations & Monaco market analysis",
      "General meetings and high-end client request handling",
    ],
  },
  {
    period: "2018",
    role: "Coverage Internship",
    company: "Natixis Banque Paris",
    details: [
      "Establishment and follow-up of institutional client relationships",
      "Execution and monitoring of banking contracts",
    ],
  },
];

const EDUCATION_ITEMS = [
  {
    period: "2022 – 2025",
    title: "Bachelor in Business Administration",
    institution: "International University of Monaco",
    note: "All courses taught in English",
  },
  {
    period: "January 2024",
    title: "Digital Project Certification",
    institution: "ECE Paris, Engineering School",
    note: "Digital strategy and engineering collaboration",
  },
  {
    period: "2019 – 2022",
    title: "Baccalaureate — Economics Specialization",
    institution: "High School Lucie Aubrac, Paris La Défense",
    note: "Economics and social sciences track",
  },
];

export function DossierSection({ onAskLili }: DossierSectionProps) {
  const [isPdfOpen, setIsPdfOpen] = useState(false);

  return (
    <section
      id="dossier"
      className="border-t border-[#1E1B18]/10 py-20 md:py-24"
    >
      <div className="mx-auto max-w-5xl px-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.18em] text-[#6B625A] uppercase">
              Attached Dossier
            </p>
            <h2 className="mt-3 font-serif text-3xl font-medium tracking-tight text-[#1E1B18] sm:text-4xl [text-wrap:balance]">
              Ines Mangui — Curriculum Vitae
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#574F48]">
              Lili carries complete knowledge of Ines Mangui&apos;s background in
              Monaco luxury yachting, real estate, and business administration—ready
              to discuss or translate her profile on voice command.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsPdfOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#1E1B18]/20 bg-[#F4EFE4] px-4 py-2.5 text-xs font-medium text-[#1E1B18] transition-colors hover:border-[#1E1B18]/45 hover:bg-[#ECE5D5] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E1B18]"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              View Original PDF
            </button>
            <button
              type="button"
              onClick={() =>
                onAskLili(
                  "Please introduce Ines Mangui's background in yachting and Monaco real estate concisely.",
                  "en"
                )
              }
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1E1B18] px-4 py-2.5 text-xs font-medium text-[#FAF6EE] transition-colors hover:bg-[#342F2A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E1B18]"
            >
              Ask Lili About Profile
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 border-y border-[#1E1B18]/10 py-5 text-sm text-[#574F48] sm:grid-cols-3">
          <div>
            <span className="block text-xs tracking-wider text-[#6B625A] uppercase">
              Role & Institution
            </span>
            <span className="mt-1 block font-medium text-[#1E1B18]">
              BBA Candidate · International University of Monaco
            </span>
          </div>
          <div>
            <span className="block text-xs tracking-wider text-[#6B625A] uppercase">
              Core Domains
            </span>
            <span className="mt-1 block font-medium text-[#1E1B18]">
              Yacht Brokerage · Luxury Real Estate · Client Relations
            </span>
          </div>
          <div>
            <span className="block text-xs tracking-wider text-[#6B625A] uppercase">
              Direct Contact
            </span>
            <span className="mt-1 block font-medium text-[#1E1B18] tabular-nums">
              +33 6.99.65.38.54 · inesmangui@gmail.com
            </span>
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h3 className="font-serif text-2xl font-medium text-[#1E1B18]">
              Experience
            </h3>
            <div className="mt-6 divide-y divide-[#1E1B18]/10">
              {EXPERIENCE_ITEMS.map((item) => (
                <article key={item.company} className="py-6 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-base font-medium text-[#1E1B18]">
                      {item.role}
                    </h4>
                    <span className="text-xs text-[#6B625A] tabular-nums">
                      {item.period}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-[#8C5A3C]">{item.company}</p>
                  <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-[#574F48]">
                    {item.details.map((detail) => (
                      <li key={detail} className="flex items-start gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#8C5A3C]/60"
                        />
                        <span>{detail}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <h3 className="font-serif text-2xl font-medium text-[#1E1B18]">
              Education & Skills
            </h3>
            <div className="mt-6 divide-y divide-[#1E1B18]/10">
              {EDUCATION_ITEMS.map((edu) => (
                <div key={edu.title} className="py-4 first:pt-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-[#1E1B18]">
                      {edu.title}
                    </p>
                    <span className="text-xs text-[#6B625A] tabular-nums shrink-0">
                      {edu.period}
                    </span>
                  </div>
                  <p className="mt-0.5 text-sm text-[#574F48]">
                    {edu.institution} · {edu.note}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-8 border-t border-[#1E1B18]/10 pt-6">
              <p className="text-xs tracking-wider text-[#6B625A] uppercase">
                Technical & Domain Fluency
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-[#574F48]">
                Yachtfolio · MYBA Contracts · Market Analysis · Website
                Development · Python · SQL · Microsoft Office Suite · French
                (Native) · English (B2–C1)
              </p>
            </div>
          </div>
        </div>
      </div>

      {isPdfOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ines Mangui Curriculum Vitae PDF"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1B18]/65 p-4 backdrop-blur-[2px]"
        >
          <div className="flex h-[85vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#1E1B18]/15 bg-[#FAF6EE] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1E1B18]/10 px-6 py-4">
              <div>
                <h3 className="font-serif text-xl font-medium text-[#1E1B18]">
                  Ines Mangui — Curriculum Vitae
                </h3>
                <p className="text-xs text-[#6B625A]">
                  Attached PDF Document · International University of Monaco
                </p>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href={CV_PDF_PATH}
                  download="CV_Ines_Mangui.pdf"
                  className="rounded-lg border border-[#1E1B18]/20 px-3 py-1.5 text-xs font-medium text-[#1E1B18] transition-colors hover:bg-[#F2ECE0] whitespace-nowrap"
                >
                  Download PDF
                </a>
                <button
                  type="button"
                  onClick={() => setIsPdfOpen(false)}
                  aria-label="Close PDF viewer"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#1E1B18] transition-colors hover:bg-[#F2ECE0] focus-visible:outline-2 focus-visible:outline-[#1E1B18]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe
              title="Ines Mangui Curriculum Vitae PDF"
              src={CV_PDF_PATH}
              className="h-full w-full flex-1 bg-[#F2ECE0]"
            />
          </div>
        </div>
      )}
    </section>
  );
}
