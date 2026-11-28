"""EJECTA's Mongo-backed studio, inference and administration API."""
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
import logging
import os
from threading import Lock
from uuid import uuid4
import joblib
from fastapi import Depends, FastAPI, HTTPException, Query, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.security import OAuth2PasswordRequestForm
from pymongo import MongoClient, ReturnDocument
from pymongo.errors import DuplicateKeyError, PyMongoError
from pipeline.gather import ARTIFACT, FEATURES
from pipeline.model import train
from schemas import NoteInput, Predict, Prediction, Register, RoleChange, Token, UserView
from security import admin, current_user, hasher, issue, verify

LOG = logging.getLogger("ejecta")
model_lock = Lock()

def now():
    return datetime.now(timezone.utc).isoformat()

def present(doc):
    return {"id":doc["_id"], **{k:v for k,v in doc.items() if k != "_id"}}

def user_view(doc):
    return dict(id=doc["_id"],email=doc["email"],role=doc["role"])

def activate(app):
    bundle = joblib.load(ARTIFACT)
    reference_ids = json.loads((ARTIFACT.parent / "reference_ids.json").read_text())
    bundle["reference_labels"] = bundle["specimens"].loc[reference_ids, "label"].to_dict()
    metrics = bundle["metrics"]
    app.state.db.metrics.replace_one({"_id":metrics["model_version"]},
        {"_id":metrics["model_version"],**metrics}, upsert=True)
    app.state.bundle = bundle
    return metrics

@asynccontextmanager
async def lifespan(app):
    secret = os.environ.get("JWT_SECRET","")
    if len(secret)<32:
        raise RuntimeError("Set JWT_SECRET to at least 32 characters.")
    client = MongoClient(os.getenv("MONGO_URI","mongodb://127.0.0.1:27017"),serverSelectionTimeoutMS=5000)
    try:
        app.state.secret = secret
        db = client[os.getenv("MONGO_DB","ejecta")]
        app.state.db = db
        db.users.create_index("email",unique=True)
        for name in ("predictions","notes"):
            db[name].create_index([("user_id",1),("created_at",-1)])
        email, password = os.getenv("ADMIN_EMAIL"), os.getenv("ADMIN_PASSWORD")
        if email and password:
            seed = Register(email=email,password=password)
            db.users.update_one({"email": str(seed.email).lower()}, {"$setOnInsert":{
                "_id":str(uuid4()), "email":str(seed.email).lower(),"password_hash":hasher.hash(password),
                "role":"admin","created_at":now()}},upsert=True)
        app.state.dummy_hash = hasher.hash(str(uuid4()))
        activate(app)
        yield
    finally:
        client.close()

app = FastAPI(title="EJECTA Laboratory",version="1.0.0",lifespan=lifespan)
app.add_middleware(CORSMiddleware,allow_origins=[os.getenv("FRONTEND_ORIGIN","http://localhost:3000")],
    allow_methods=["GET","POST","PUT","DELETE"],allow_headers=["Authorization","Content-Type"])

@app.exception_handler(RequestValidationError)
async def invalid_request(request, exc):
    # Pydantic includes the submitted input by default, which can contain passwords.
    errors = [{"loc":e["loc"],"msg":e["msg"],"type":e["type"]} for e in exc.errors()]
    return JSONResponse(status_code=422,content={"detail":errors})

@app.exception_handler(PyMongoError)
async def unavailable(request, exc):
    LOG.error("MongoDB operation failed (%s)",type(exc).__name__)
    return JSONResponse(status_code=503,content={"detail":"The laboratory database is unavailable. Retry shortly."})

@app.get("/health")
def health(request: Request):
    request.app.state.db.command("ping")
    return {"status":"ok", "model_version":request.app.state.bundle["metrics"]["model_version"]}

@app.post("/register",response_model=UserView,status_code=201)
def register(body: Register, request: Request):
    record = dict(_id=str(uuid4()),email=str(body.email).lower(),password_hash=hasher.hash(body.password),role="user",created_at=now())
    try:
        request.app.state.db.users.insert_one(record)
    except DuplicateKeyError:
        raise HTTPException(409,"This email is already registered.")
    return user_view(record)

@app.post("/token",response_model=Token)
def login(request: Request, form: OAuth2PasswordRequestForm = Depends()):
    user = request.app.state.db.users.find_one({"email":form.username.strip().lower()})
    match = verify(user["password_hash"] if user else request.app.state.dummy_hash,form.password)
    if not match or not user:
        raise HTTPException(401,"Email or password is incorrect.",headers={"WWW-Authenticate":"Bearer"})
    return Token(access_token=issue(user,request.app.state.secret),email=user["email"],role=user["role"])

@app.get("/me",response_model=UserView)
def me(user=Depends(current_user)):
    return user_view(user)

def require_specimen(bundle, key):
    if key not in bundle["specimens"].index:
        raise HTTPException(404,"Specimen is not in the evaluation collection.")

@app.post("/predict",response_model=Prediction,status_code=201)
def predict(body: Predict,request: Request,user=Depends(current_user)):
    bundle = request.app.state.bundle
    require_specimen(bundle,body.specimen_id)
    particle = bundle["specimens"].loc[[body.specimen_id]]
    probabilities = bundle["model"].predict_proba(particle[FEATURES])[0]
    scores = dict(zip(bundle["model"].classes_,map(float,probabilities)))
    prediction = max(scores,key=scores.get)
    expert = particle.iloc[0]["label"]
    examples = {}
    for key, label in bundle["reference_labels"].items():
        if key != body.specimen_id and label in (expert, prediction):
            examples.setdefault(label, key)
    result = Prediction(references=examples, id=str(uuid4()),**body.model_dump(),prediction=max(scores,key=scores.get),
        expert_label=particle.iloc[0]["label"],probabilities=scores,model_version=bundle["metrics"]["model_version"],created_at=now())
    doc = result.model_dump(exclude={"id"})
    inputs = particle.iloc[0][FEATURES]
    request.app.state.db.predictions.insert_one(dict(_id=result.id,user_id=user["_id"],
        measurements={k:float(v) if v==v else None for k,v in inputs.items()},**doc))
    return result

def page(collection, query, limit, skip, projection=None):
    return [present(d) for d in collection.find(query,projection).sort([("created_at",-1),("_id",-1)]).skip(skip).limit(limit)]

@app.get("/history",response_model=list[Prediction])
def history(request: Request,limit: int=Query(50,ge=1,le=200),skip: int=Query(0,ge=0),user=Depends(current_user)):
    return page(request.app.state.db.predictions,{"user_id":user["_id"]},limit,skip,{"user_id":0,"measurements":0})

@app.get("/metrics")
def metrics(request: Request,user=Depends(current_user)):
    version = request.app.state.bundle["metrics"]["model_version"]
    return request.app.state.db.metrics.find_one({"_id":version},{"_id":0})

@app.get("/notes")
def notes(request: Request,limit: int=Query(100,ge=1,le=200),skip: int=Query(0,ge=0),user=Depends(current_user)):
    return page(request.app.state.db.notes,{"user_id":user["_id"]},limit,skip,{"user_id":0})

@app.post("/notes",status_code=201)
def new_note(body: NoteInput,request: Request,user=Depends(current_user)):
    require_specimen(request.app.state.bundle,body.specimen_id)
    record = {"_id":str(uuid4()),**body.model_dump(),"created_at":now(),"updated_at":now()}
    request.app.state.db.notes.insert_one(dict(record,user_id=user["_id"]))
    return present(record)

@app.get("/notes/{note_id}")
def read_note(note_id: str,request: Request,user=Depends(current_user)):
    note = request.app.state.db.notes.find_one({"_id":note_id,"user_id":user["_id"]},{"user_id":0})
    if not note:
        raise HTTPException(404,"Entry not found.")
    return present(note)

@app.put("/notes/{note_id}")
def edit_note(note_id: str,body: NoteInput,request: Request,user=Depends(current_user)):
    require_specimen(request.app.state.bundle,body.specimen_id)
    record = request.app.state.db.notes.find_one_and_update({"_id":note_id,"user_id":user["_id"]},
        {"$set":dict(body.model_dump(),updated_at=now())},projection={"user_id":0},return_document=ReturnDocument.AFTER)
    if not record:
        raise HTTPException(404,"Entry not found.")
    return present(record)

@app.delete("/notes/{note_id}",status_code=204)
def delete_note(note_id: str,request: Request,user=Depends(current_user)):
    if not request.app.state.db.notes.delete_one({"_id":note_id,"user_id":user["_id"]}).deleted_count:
        raise HTTPException(404,"Entry not found.")
    return Response(status_code=204)

@app.get("/admin/users",response_model=list[UserView])
def users(request: Request,limit: int=Query(100,ge=1,le=200),skip: int=Query(0,ge=0),user=Depends(admin)):
    return page(request.app.state.db.users,{},limit,skip,{"email":1,"role":1})

@app.get("/admin/logs")
def logs(request: Request,limit: int=Query(100,ge=1,le=200),skip: int=Query(0,ge=0),user=Depends(admin)):
    return page(request.app.state.db.predictions,{},limit,skip,{"measurements":0})

@app.put("/admin/users/{user_id}",response_model=UserView)
def change_role(user_id: str,body: RoleChange,request: Request,user=Depends(admin)):
    if user_id==user["_id"] and body.role!="admin":
        raise HTTPException(409,"You cannot demote your own account.")
    record = request.app.state.db.users.find_one_and_update({"_id":user_id},{"$set":{"role":body.role}},return_document=ReturnDocument.AFTER)
    if not record:
        raise HTTPException(404,"User not found.")
    return user_view(record)

@app.delete("/admin/users/{user_id}",status_code=204)
def delete_user(user_id: str,request: Request,user=Depends(admin)):
    if user_id==user["_id"]:
        raise HTTPException(409,"You cannot remove your own account.")
    if not request.app.state.db.users.delete_one({"_id":user_id}).deleted_count:
        raise HTTPException(404,"User not found.")
    return Response(status_code=204)

@app.post("/admin/reload")
def reload_model(request: Request,user=Depends(admin)):
    with model_lock:
        metrics = activate(request.app)
    return {"model_version":metrics["model_version"]}

@app.post("/admin/retrain")
def retrain_model(request: Request,user=Depends(admin)):
    if not model_lock.acquire(blocking=False):
        raise HTTPException(409,"A model update is already in progress.")
    try:
        train()
        return {"model_version":activate(request.app)["model_version"]}
    finally:
        model_lock.release()

