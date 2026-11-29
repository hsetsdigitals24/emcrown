// Server component: editable insurance summary and appointment documents.
import Container from "@/components/layout/Container";
import BlockHeading from "@/components/home/BlockHeading";
import Button from "@/components/ui/Button";
import type { InsuranceContent } from "@/types/home";
export default function Insurance({ content }: { content: InsuranceContent }) {
  return <section id={content.id} className="home-section reference-insurance" aria-labelledby={content.id + "-heading"} data-cms-group="insurance">
    <Container><div className="reference-insurance-grid"><div><BlockHeading content={content} cmsPrefix="insurance" /><Button purpose="primary" href={content.buttonLink} cmsField="insurance.buttonLabel">{content.buttonLabel}<span aria-hidden="true">›</span></Button></div></div></Container>
  </section>;
}
