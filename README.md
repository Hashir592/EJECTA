# EJECTA

EJECTA is a scroll-driven science exhibition and an ash-identification studio. Follow a popcorn kernel through a fracture and a volcanic landscape, choose a photographed grain, and compare your identification with a trained model and the archive expert.

## Group members

| Name | Roll number |
| --- | --- |
| Muhammad Ali Hashir | 241467 |
| Sohaib ul hassan | 241377 |
| Kashir Waheed | 241375 |

## Run locally (lab style — main way)

You need Python 3.12+, Node.js 22+ and MongoDB Community running on `localhost:27017`. Commands are for Mac/Linux; on Windows use `.venv\Scripts\activate` instead of `source .venv/bin/activate`.

**1. Secrets.** Copy `.env.example` to `.env` in this folder and fill in the values. `JWT_SECRET` must be at least 32 random characters, e.g. from `python3 -c "import secrets; print(secrets.token_urlsafe(48))"`. `ADMIN_EMAIL` / `ADMIN_PASSWORD` create the admin account on first start (10+ characters with a letter and a number; use a normal email domain, not `.test`).

**2. Backend (FastAPI, port 8000)** — terminal 1:
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
`load_dotenv()` reads the `.env` from step 1. API docs: http://localhost:8000/docs

**3. Catalog (Express, port 4001)** — terminal 2, optional (the atlas falls back to the shipped list if it isn't running):
```bash
cd catalog
npm install
PORT=4001 npm start
```

**4. Frontend (Next.js, port 3000)** — terminal 3:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:3000, choose **Open lab**, create an account and select a grain. If the API is not on `localhost:8000`, set `NEXT_PUBLIC_API_URL` before `npm run dev`.

## Run with Docker (optional)

With Docker running and `.env` filled in as in step 1:
```bash
docker compose -p ejecta up --build -d
```
Open http://localhost:3000. Stop with `docker compose -p ejecta stop`; see logs with `docker compose -p ejecta logs`.

The admin page manages users, reloads the fitted model and shows prediction logs. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` **before first registering that email**.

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

- **Frontend** — Next.js App Router and React in plain JavaScript, scroll-controlled video, Canvas and Recharts. The browser calls FastAPI with `fetch()` and keeps the short-lived JWT in `localStorage` (see `context/AuthContext.jsx`).
- **Backend** — FastAPI, Pydantic, scikit-learn and MongoDB. Access local API documentation at [FastAPI docs](http://localhost:8000/docs). Reproduce training with `python -m pipeline.model` inside `backend/` (or `docker compose -p ejecta exec backend python -m pipeline.model`) and reload in Admin.
- **Catalog** — Express serves the public specimen list and filtering. The shipped manifest allows static generation before the catalog service starts. Run catalog checks with `npm ci --prefix catalog` and `npm test --prefix catalog`. Check the frontend builds with `npm run build --prefix frontend`.

