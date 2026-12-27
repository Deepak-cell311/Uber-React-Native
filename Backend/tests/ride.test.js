import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import {createRideRouter} from '../routes/rideRoutes.js';

const secret = 'test-secret-not-production-32-bytes-only';
const alice = 'aaaaaaaaaaaaaaaaaaaaaaaa', bob='bbbbbbbbbbbbbbbbbbbbbbbb';
const sign=(id,extra={},options={})=>jwt.sign({id,...extra},secret,{expiresIn:'2h',...options});
const rows = [];
const match=(r,f)=>Object.entries(f).every(([k,v])=>r[k]===v);
const rides={
  async create(data) {const row={...data,_id:String(rows.length+1).padStart(24,'0'),status:'requested',createdAt:new Date(),updatedAt:new Date()};rows.push(row);return row;},
  find(filter){const result=rows.filter(r=>match(r,filter)).reverse();return{sort(){return this;},limit(n){return Promise.resolve(result.slice(0,n));}};},
  async findOne(filter){return rows.find(r=>match(r,filter));},
  async exists(filter){return rows.some(r=>match(r,filter));},
  async findOneAndUpdate(filter,update){const row=rows.find(r=>match(r,filter));if(!row)return null;Object.assign(row,update.$set);return row;}
};
let server,base;
before(async()=>{
 const app=express();app.use(express.json());app.use('/api/rides',createRideRouter({rides,users:{exists:async f=>[alice,bob].includes(f._id)},secret:()=>secret}));
 server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 base='http://127.0.0.1:'+server.address().port+'/api/rides';
});
after(()=>new Promise(resolve=>server.close(resolve)));
async function call(path='',token=sign(alice),method='GET',body) {
 const r=await fetch(base+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()};
}
const pair={pickup:'Demo Station',dropoff:'Demo Park'};
test('missing, expired, invalid algorithm and nonexistent identity denied',async()=>{
 for (const token of [null,'invalid',sign(alice,{}, {expiresIn:-1}),sign(alice,{}, {algorithm:'HS384'}),sign('cccccccccccccccccccccccc')]) assert.equal((await call('',token)).status,401);
});
test('quote is deterministic and validates synthetic places, no client fare or owner injection',async()=>{
 const a=await call('/quote',sign(alice),'POST',pair);
 assert.equal(a.status,200);assert.deepEqual(a.data,{...pair,distanceKm:5,etaMinutes:15,farePaise:9500});
 for(const body of [{...pair,owner:bob},{...pair,farePaise:0},{pickup:'Demo Park',dropoff:'Demo Park'},{pickup:'Real address',dropoff:'Demo Park'},{pickup:'__proto__',dropoff:'Demo Park'}]) assert.equal((await call('/quote',sign(alice),'POST',body)).status,400);
});
test('create, read, list and status guard enforce ownership and retain ride history',async()=>{
 const created=await call('',sign(alice),'POST',pair);assert.equal(created.status,201);
 const id=created.data.id;assert.equal(created.data.status,'requested');assert.equal(created.data.owner,undefined);
 assert.equal((await call('/'+id,sign(bob))).status,404);
 assert.deepEqual((await call('',sign(bob))).data,[]);
 assert.equal((await call('/bad',sign(alice))).status,404);
 assert.equal((await call('/'+id+'/status',sign(bob),'PATCH',{from:'requested',to:'in_progress'})).status,404);
 assert.equal((await call('/'+id+'/status',sign(alice),'PATCH',{from:'requested',to:'completed'})).status,400);
 const results=await Promise.all([call('/'+id+'/status',sign(alice),'PATCH',{from:'requested',to:'in_progress'}),call('/'+id+'/status',sign(alice),'PATCH',{from:'requested',to:'cancelled'})]);
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);
 const status=(await call('/'+id)).data.status;
 if(status==='in_progress') assert.equal((await call('/'+id+'/status',sign(alice),'PATCH',{from:status,to:'completed'})).status,200);
 assert.ok(['completed','cancelled'].includes((await call('/'+id)).data.status));
 assert.equal((await call('/'+id+'/status',sign(alice),'PATCH',{from:'completed',to:'requested'})).status,400);
 assert.equal((await call()).data[0].id,id);
});

test('cancelled and completed are separate terminal states, never reversible',async()=>{
 for (const terminal of ['cancelled','completed']) {
  const {data:ride}=await call('',sign(alice),'POST',pair);
  const path='/'+ride.id+'/status';
  if (terminal==='completed') assert.equal((await call(path,sign(alice),'PATCH',{from:'requested',to:'in_progress'})).status,200);
  const source=terminal==='completed'?'in_progress':'requested';
  assert.equal((await call(path,sign(alice),'PATCH',{from:source,to:terminal})).status,200);
  assert.equal((await call(path,sign(alice),'PATCH',{from:source,to:terminal})).status,409);
  assert.equal((await call('/'+ride.id)).data.status,terminal);
 }
});
