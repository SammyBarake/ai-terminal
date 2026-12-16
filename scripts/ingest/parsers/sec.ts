import { dataPath, readJson } from "../io.ts";
import { Company } from "../normalize/schemas.ts";
import type { Parser } from "../types.ts";

/**
 * SEC EDGAR (public domain, keyless). Fair-access policy: <=10 req/s and a
 * descriptive User-Agent with contact details (enforced in http.ts).
 *   submissions:  https://data.sec.gov/submissions/CIK##########.json
 *   companyfacts: https://data.sec.gov/api/xbrl/companyfacts/CIK##########.json
 */

const FILING_FORMS = new Set(["8-K", "10-K", "10-Q", "20-F", "6-K", "S-1", "DEF 14A"]);
const US_GAAP_CONCEPTS = [
  "Revenues",
  "RevenueFromContractWithCustomerExcludingAssessedTax",
  "NetIncomeLoss",
  "OperatingIncomeLoss",
  "ResearchAndDevelopmentExpense",
  "PaymentsToAcquirePropertyPlantAndEquipment",
  "Assets",
  "CashAndCashEquivalentsAtCarryingValue",
];
const DEI_CONCEPTS = ["EntityCommonStockSharesOutstanding", "EntityPublicFloat"];

interface Submissions {
  cik: string;
  name: string;
  tickers?: string[];
  exchanges?: string[];
  sicDescription?: string;
  fiscalYearEnd?: string;
  stateOfIncorporation?: string;
  website?: string;
  investorWebsite?: string;
  lei?: string;
  addresses?: { business?: Record<string, string | null> };
  filings: {
    recent: {
      accessionNumber: string[];
      filingDate: string[];
      reportDate: string[];
      form: string[];
      primaryDocument: string[];
      items: string[];
    };
  };
}

interface FactUnit {
  end: string;
  val: number;
  fy?: number;
  fp?: string;
  form?: string;
  filed?: string;
  frame?: string;
  start?: string;
}
interface CompanyFacts {
  facts?: Record<string, Record<string, { label?: string; units?: Record<string, FactUnit[]> }>>;
}

function pad(cik: number): string {
  return String(cik).padStart(10, "0");
}

export const secEdgar: Parser = async ({ source, fetchedAt, get }) => {
  const companies = readJson<unknown[]>(dataPath("companies.json"), [])
    .map((c) => Company.safeParse(c))
    .filter((r) => r.success)
    .map((r) => r.data)
    .filter((c) => c.cik !== null);

  const profiles: unknown[] = [];
  const outputs = [];
  let factFiles = 0;

  for (const c of companies) {
    const cik = c.cik!;
    const sub = (await get(`https://data.sec.gov/submissions/CIK${pad(cik)}.json`, { accept: "application/json" })).json<Submissions>();
    const r = sub.filings.recent;
    const filings = [];
    for (let i = 0; i < r.accessionNumber.length && filings.length < 25; i++) {
      if (!FILING_FORMS.has(r.form[i])) continue;
      const accNoDash = r.accessionNumber[i].replace(/-/g, "");
      filings.push({
        form: r.form[i],
        filingDate: r.filingDate[i],
        reportDate: r.reportDate[i] || null,
        accession: r.accessionNumber[i],
        items: r.items[i] || null,
        url: `https://www.sec.gov/Archives/edgar/data/${cik}/${accNoDash}/${r.primaryDocument[i]}`,
      });
    }
    profiles.push({
      id: c.id,
      cik,
      name: sub.name,
      tickers: sub.tickers ?? [],
      exchanges: sub.exchanges ?? [],
      sicDescription: sub.sicDescription ?? null,
      fiscalYearEnd: sub.fiscalYearEnd ?? null,
      stateOfIncorporation: sub.stateOfIncorporation ?? null,
      website: sub.website || null,
      investorWebsite: sub.investorWebsite || null,
      lei: sub.lei || c.lei,
      businessAddress: sub.addresses?.business ?? null,
      filings,
      atomFeed: `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${pad(cik)}&type=8-K&dateb=&owner=include&count=40&output=atom`,
      fetchedAt,
    });

    // Company facts (XBRL). Slim to a handful of concepts, annual + quarterly.
    try {
      const facts = (await get(`https://data.sec.gov/api/xbrl/companyfacts/CIK${pad(cik)}.json`, { accept: "application/json", maxBytes: 64 * 1024 * 1024 })).json<CompanyFacts>();
      const slim: Record<string, { label: string | null; unit: string; values: FactUnit[] }> = {};
      const grab = (taxonomy: string, concepts: string[]) => {
        for (const concept of concepts) {
          const node = facts.facts?.[taxonomy]?.[concept];
          if (!node?.units) continue;
          const [unit, values] = Object.entries(node.units)[0] ?? [];
          if (!unit || !values) continue;
          slim[concept] = {
            label: node.label ?? null,
            unit,
            values: values
              .filter((v) => v.form === "10-K" || v.form === "10-Q" || v.form === "20-F")
              .map(({ end, val, fy, fp, form, filed, frame, start }) => ({ end, val, fy, fp, form, filed, frame, start }))
              .sort((a, b) => (a.end < b.end ? 1 : -1))
              .slice(0, 60),
          };
        }
      };
      grab("us-gaap", US_GAAP_CONCEPTS);
      grab("dei", DEI_CONCEPTS);
      outputs.push({ file: `company_facts/${cik}.json`, data: { id: c.id, cik, name: sub.name, fetchedAt, concepts: slim } });
      factFiles++;
    } catch (err) {
      console.warn(`[sec] companyfacts failed for ${c.id}: ${(err as Error).message}`);
    }
  }

  outputs.push({ file: "companies/profiles.json", data: { source: source.id, fetchedAt, profiles } });
  return { summary: `${profiles.length} profiles, ${factFiles} companyfacts files`, outputs };
};
