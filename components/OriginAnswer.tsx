import { formatIsoDate } from "@/lib/format";
import { explainOrigin } from "@/lib/rules/explain";
import type { OriginCheck, SupplyChain } from "@/lib/types";
import { ExternalLink } from "./SourcesBlock";

/** The answer at the top: what is stated, what has to be stated, what is missing. */
export function OriginAnswer({ chain, check }: { chain: SupplyChain; check: OriginCheck }) {
  const { headline, stated, open, duty, missing } = explainOrigin(check, chain.unparsed);
  // One short value may be large. Several countries or a whole sentence need the room.
  const large = stated.length + (open ? 1 : 0) === 1 && (stated[0] ?? "").length <= 14;
  const slot = `flex min-h-24 min-w-0 grow items-end rounded-[10px] px-4 py-3 font-bold tracking-[-0.035em] ${
    large ? "title-lg sm:min-h-40" : "title-md"
  }`;

  return (
    <section aria-labelledby="origin-answer" className="flex flex-col gap-8">
      <div className="flex flex-col gap-5">
        <h2 id="origin-answer" className="title-lg max-w-[14em]">
          {headline}
        </h2>
        <ul aria-label="Herkunft laut Datenbank" className="flex flex-wrap gap-1.5">
          {stated.map((value) => (
            <li key={value} className={`container-ribs ${slot}`}>
              <span className="min-w-0 break-words hyphens-auto">{value}</span>
            </li>
          ))}
          {open && <li className={`border-[3px] border-dashed border-ink ${slot}`}>{open}</li>}
        </ul>
        {chain.legs.length > 0 && check.countries.length > 0 && (
          <a
            href="#reise"
            className="inline-flex min-h-11 items-center self-start underline underline-offset-4"
          >
            Weg auf der Karte ansehen
          </a>
        )}
      </div>

      <div className="grid gap-x-12 gap-y-8 md:grid-cols-2">
        <Fact question="Muss das angegeben sein?" answer={duty.answer}>
          <p>{duty.text}</p>
          {check.rule && (
            <ul className="flex flex-col gap-1 text-base">
              {check.rule.sources.map(({ label, url, checkedOn }) => (
                <li key={url}>
                  <ExternalLink href={url}>{label}</ExternalLink>, geprüft am{" "}
                  {formatIsoDate(checkedOn)}
                </li>
              ))}
            </ul>
          )}
        </Fact>
        <Fact question="Was fehlt?" answer={missing.answer}>
          {missing.text.map((sentence) => (
            <p key={sentence}>{sentence}</p>
          ))}
        </Fact>
      </div>
    </section>
  );
}

function Fact({
  question,
  answer,
  children,
}: {
  question: string;
  answer: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex max-w-[36em] flex-col gap-2 border-t-[3px] border-ink pt-3">
      <h3 className="text-base font-medium tracking-normal">{question}</h3>
      <p className="title-md font-bold tracking-[-0.035em]">{answer}</p>
      {children}
    </div>
  );
}
