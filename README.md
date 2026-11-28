# EJECTA

EJECTA is a scroll-driven science exhibition and an ash-identification studio. Follow a popcorn kernel through a fracture and a volcanic landscape, choose a photographed grain, and compare your identification with a trained model and the archive expert.

## Group members

| Name | Roll number |
| --- | --- |
| Muhammad Ali Hashir | 241467 |
| Sohaib ul hassan | 241377 |
| Kashir Waheed | 241375 |

## Run locally

Install Docker Desktop with Compose, start its engine, and open a terminal in the project directory. On first setup in PowerShell, create a local secret with the following commands.

```powershell
if (!(Test-Path .env)) {
  $secret = [byte[]]::new(48)
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($secret)
  Set-Content .env ("JWT_SECRET=" + [Convert]::ToBase64String($secret))
}
docker compose -p ejecta up --build -d
```

Open [the exhibition](http://localhost:3000). Choose **Open lab**, create an account and select a grain. MongoDB retains notebooks and prediction history in a named volume. Use `docker compose -p ejecta stop` to stop the services, or `docker compose -p ejecta logs` to inspect startup. The first build downloads dependencies. The research table, fitted pipeline, fonts, exhibition art and curated photographs are included for subsequent offline use.

To enable administrator access, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the local environment file **before first registering that email**, then recreate the backend service. Use at least 10 characters with a letter and a number. The admin page manages users, reloads the fitted model and displays prediction logs. The admin-only retraining endpoint also runs the full pipeline.

## Demonstration

1. On the landing page, scroll slowly through the fracture and reverse direction. The chapter controls also support keyboard navigation.
2. Open a grain from the final chapter or filter the public atlas by volcano. Signing in returns you to that grain.
3. Adjust focus and zoom. Make an optional guess and analyze. Inspect the expert label, probabilities and reference specimens.
4. Save an observation, edit it in the notebook, and reopen a grain from your analysis history.
5. Open Model Performance and select a class for its ROC curve. The confusion matrix has an accessible table of exact values.

## Model results

| Model | Held-out grains | Accuracy | Macro precision | Macro recall | Macro F1 |
| --- | ---: | ---: | ---: | ---: | ---: |
| volcash-lr-v1 | 1,259 | 50.12% | 34.17% | 45.93% | 32.35% |

The course-approved VolcAshDB dataset provides the ash measurements and reference labels. The evaluation uses entire eruption groups. It includes 951 expert-labeled altered grains, so the aggregate accuracy needs to be read alongside class performance. See the [project report](docs/report.md) for data provenance, rendering choices, pipeline stages, and attribution.

![Exhibition opening frame](docs/screenshots/exhibition.webp)

![Specimen identification studio](docs/screenshots/studio.png)

![Measured model performance](docs/screenshots/metrics.png)

## Engineering

- **Frontend** — Next.js App Router, React, TypeScript, scroll-controlled video, Canvas and Recharts. Next forwards private calls to FastAPI with a short-lived token held in an HTTP-only cookie.
- **Backend** — FastAPI, Pydantic, scikit-learn and MongoDB. Access local API documentation at [FastAPI docs](http://localhost:8000/docs). Reproduce training using `docker compose -p ejecta exec backend python -m pipeline.model` and reload in Admin.
- **Catalog** — Express serves the public specimen list and filtering. The shipped manifest allows static generation before the catalog service starts. Run catalog checks with `npm ci --prefix catalog` and `npm test --prefix catalog`. Run frontend type checks with `npm ci --prefix frontend` and `npm run typecheck --prefix frontend`.

