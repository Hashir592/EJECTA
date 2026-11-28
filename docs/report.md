# EJECTA project report

## The scientific question

Can optical measurements distinguish altered material, free crystals, juvenile ash and lithic fragments in held-out eruption samples? Visitors examine one archived grain before seeing the model and expert answers. The public exhibition introduces the relationship between expanding gas and cavities through an illustrated popcorn-to-crater transition. The [USGS Tephra Popcorn activity](https://pubs.usgs.gov/gip/19/downloads/Chapter_2/Activities/Tephra_popcorn.pdf) informed that analogy.

## Data and model

The course-approved VolcAshDB dataset contains 6,301 rows. The training code validates and checksum-verifies the authors' processed table. The pipeline's gather, clean, features, model and evaluate modules are directly callable through the administrator retraining action. Cleaning normalizes source fields, checks duplicate identifiers, counts missing measurements and filters extreme training outliers in elongation and aspect ratio using three-IQR outer fences. No source IDs or expert labels enter the 39-column measurement vector. [Processed table and license](../backend/data/raw/README.md)

Three eruption groups (ME-DB2, SG-DB1 and SG-DB2) supplied 1,259 held-out grains. Of 5,042 candidate training grains, the fitted cleaning rule excluded 69. A median imputer, selected log transforms, standardization and class-balanced logistic regression form the pipeline. FastAPI loads the artifact at startup and records evaluation metrics in MongoDB with the model version and generation time. The dataset's expert label provides the evaluation reference. The minority-class performance and restricted geography limit generalization.

The 16 photographed exhibition specimens are balanced by class and intentionally curated. Their small selection is for interaction. The confusion matrix, ROC curves and scores come from all 1,259 held-out records. Accuracy is 50.12%, macro precision 34.17%, macro recall 45.93%, and macro F1 32.35%.

## Image provenance and creative credits

Microscope photographs are adapted from Damià Benet and colleagues' [VolcAshDB classified particle image archive](https://doi.org/10.6084/m9.figshare.c.7644656), used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Images were resized, converted to WebP and assigned neutral IDs. The private catalog manifest records the exact source file for each image. The reproduction script uses the corresponding archived PNG and verifies its CRC. See also the [original database paper](https://doi.org/10.1007/s00445-023-01695-4).

The kernel, fracture and crater exhibition plates are AI-generated artwork. The crater is an illustrative landscape. The six-second Rupture clip was generated with Kling using the intact and opened kernel images as references. The amber volcanic-glass cross-section in the opening animation was generated with OpenAI ImageGen. The interface, code and documentation were developed with OpenAI Codex assistance. The curated laboratory images and model performance figures use the research data. The supplied frontend-design, premium-web-design, Apple interface-motion, writing-plans and 3D web experience guidance informed the visual and interaction design.

## Routing and persistence

The public landing and methods pages use static generation for immediate content. The atlas uses hourly incremental static regeneration from Express and groups images by volcano. The login and registration controls hydrate as client forms. The protected studio and metrics perform interactive inference and authenticated data fetching on the client. Next's route guard redirects logged-out visitors with a return URL. FastAPI independently checks JWT signature, expiry, active role and account existence.

MongoDB stores users, metrics, prediction inputs and outputs, and user-owned observations. The notebook supports create, read, update and delete. Argon2id protects passwords, JWTs expire after 30 minutes, and the browser receives an HTTP-only cookie. Invalid credentials receive generic errors. Authenticated users need the administrator role for model maintenance and account management.

## Review in the viva

Trace a neutral specimen ID from the atlas to its measured row, follow one inference through the fitted preprocessing, and compare the outcome with the archived expert label. Explain the uneven class distribution using the matrix and macro metrics. Demonstrate a notebook edit, a page refresh and a denied administrative request from a standard account.

