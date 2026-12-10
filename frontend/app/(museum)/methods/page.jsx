// Lab 9 (Next.js): a static page (SSG) explaining the method; Link for client-side navigation.
import Link from "next/link";
export default function Methods() {
  return (
    <>
      <p className="kicker">Model documentation</p>
      <h1>Reading the grain.</h1>
      <div className="reading">
        <p className="lead">
          An ash particle carries a record of the material that formed it. EJECTA uses its outline,
          surface texture and color to identify one of four particle types.
        </p>
        <h2>The collection</h2>
        <p>
          The original research table includes 6,301 observations. Each studio specimen links
          measured features to an archived microscope photograph. The expert identification stays
          hidden until analysis.
        </p>
        <h2>Four material types</h2>
        <dl>
          <dt>Altered material</dt>
          <dd>Material modified by chemical or hydrothermal processes.</dd>
          <dt>Free crystal</dt>
          <dd>An individual mineral crystal liberated during fragmentation.</dd>
          <dt>Juvenile</dt>
          <dd>A fragment derived from magma involved in the eruption.</dd>
          <dt>Lithic</dt>
          <dd>A fragment of pre-existing rock.</dd>
        </dl>
        <h2>Evaluation</h2>
        <p>
          Entire eruption groups are held out for evaluation. The pipeline learns preprocessing from
          training data and uses numerical measurements to estimate a class. The confusion matrix
          and class-specific ROC curves show how it performs across all four materials.
        </p>
        <Link className="action" href="/metrics">
          View model metrics ↗
        </Link>
        <h2>Source collection</h2>
        <a href="https://doi.org/10.6084/m9.figshare.c.7644656">VolcAshDB particle archive ↗</a>
      </div>
    </>
  );
}
