import type { ReactNode } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@nimbus/ui/components/ui/accordion";
import { container } from "../landing/container";
import { Reveal } from "../landing/reveal";

export function LegalDoc({
  updated,
  children,
}: {
  updated: string;
  children: ReactNode;
}) {
  return (
    <section className="pb-20 lg:pb-28">
      <div className={`${container} max-w-[720px]`}>
        <Reveal>
          <p className="font-sans text-[13px] text-ink-faint">
            Last updated {updated}
          </p>
        </Reveal>
        <Reveal>
          <Accordion
            type="single"
            collapsible
            className="mt-6 border-t border-hairline"
          >
            {children}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <AccordionItem value={title}>
      <AccordionTrigger className="font-heading text-[19px] font-bold tracking-[-0.01em] text-ink hover:no-underline">
        {title}
      </AccordionTrigger>
      <AccordionContent className="text-[15px] leading-[1.7] text-ink-muted">
        {children}
      </AccordionContent>
    </AccordionItem>
  );
}
