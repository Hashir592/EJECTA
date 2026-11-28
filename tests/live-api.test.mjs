import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const api = process.env.EJECTA_TEST_API || "http://127.0.0.1:8000";
const specimens = JSON.parse(await readFile(new URL("../frontend/public/specimens/catalog.json", import.meta.url)));
const call = async (path, method="GET", body, token) => {
  const headers = {};
  if (token) headers.authorization = "Bearer "+token;
  const form = body instanceof URLSearchParams;
  if (body) headers["content-type"] = form ? "application/x-www-form-urlencoded" : "application/json";
  return fetch(api+path,{method,headers,body:form?body:body&&JSON.stringify(body)});
};

test("authenticated laboratory flow and owner isolation",async()=>{
  for (const path of ["/metrics","/history","/notes"]) assert.equal((await call(path)).status,401);
  const accounts = [];
  for(let i=0;i<2;i++){
    const email="test-"+randomUUID()+"@example.org",password=randomUUID()+"A1";
    const result=await call("/register","POST",{email,password});
    assert.equal(result.status,201);
    assert.equal((await call("/register","POST",{email,password})).status,409);
    const auth=await call("/token","POST",new URLSearchParams({username:email,password}));
    assert.equal(auth.status,200);
    accounts.push((await auth.json()).access_token);
  }
  const [owner,other]=accounts, specimen_id=specimens[0].id;
  assert.equal((await call("/admin/users","GET",undefined,owner)).status,403);
  const inference=await call("/predict","POST",{specimen_id,guess:"Lithic"},owner);
  assert.equal(inference.status,201);
  const prediction=await inference.json();
  assert.equal(prediction.specimen_id,specimen_id);
  assert.ok(Math.abs(Object.values(prediction.probabilities).reduce((a,b)=>a+b,0)-1)<1e-6);
  assert.ok(Object.values(prediction.references).every(id=>specimens.some(s=>s.id===id)));
  assert.equal((await (await call("/history","GET",undefined,other)).json()).length,0);
  const metrics=await (await call("/metrics","GET",undefined,owner)).json();
  assert.equal(metrics.confusion_matrix.flat().reduce((a,b)=>a+b,0),metrics.test_count);
  assert.equal(metrics.test_count,1259);
  const payload={title:"Field test",text:"Rough outline",specimen_id};
  const note=await (await call("/notes","POST",payload,owner)).json();
  assert.equal((await call("/notes/"+note.id,"GET",undefined,other)).status,404);
  assert.equal((await call("/notes/"+note.id,"PUT",{...payload,text:"Updated"},owner)).status,200);
  assert.equal((await call("/notes/"+note.id,"DELETE",undefined,other)).status,404);
  assert.equal((await call("/notes/"+note.id,"DELETE",undefined,owner)).status,204);
});

