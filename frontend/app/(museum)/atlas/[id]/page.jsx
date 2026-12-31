// Lab 9: dynamic route. The folder name [id] means /atlas/EJ-00427E41FED7 opens this page
// with params.id = "EJ-00427E41FED7".
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";

export const revalidate = 3600;
// Only the ids returned by generateStaticParams are valid; any other id gets a real 404.
export const dynamicParams = false;

// SSG: pre-build one HTML page per specimen at build time.
export async function generateStaticParams() {
  const specimens = await getCatalog();
  return specimens.map((s) => ({ id: s.id }));
}

// Sets the browser tab title for each specimen.
export async function generateMetadata({ params }) {
  const { id } = await params;
  return { title: id };
}

export default async function SpecimenPage({ params }) {
  const { id } = await params; // in Next.js 15+, params is a Promise
  const specimen = (await getCatalog()).find((s) => s.id === id);
  if (!specimen) notFound(); // shows app/not-found.jsx with a 404 status

  return (
    <article className="columns">
      <div className="slide">
        <img src={specimen.image} alt={`Microscope photograph from ${specimen.volcano}`} />
      </div>
      <section>
        <p className="kicker">Specimen {specimen.id}</p>
        <h1>{specimen.volcano}</h1>
        <dl>
          <dt>Eruption</dt>
          <dd>{specimen.eruption}</dd>
          <dt>Magnification</dt>
          <dd>{specimen.magnification}</dd>
          <dt>Image size</dt>
          <dd>
            {specimen.width} × {specimen.height} px
          </dd>
        </dl>
        <Link className="action" href={`/studio?specimen=${specimen.id}`}>
          Examine in the lab ↗
        </Link>{" "}
        <Link href="/atlas">← Back to atlas</Link>
      </section>
    </article>
  );
}
