import {test} from "node:test";
import assert from "node:assert/strict";
import {ledger,conserved,evolve} from "./matter-momentum.mjs";
const L=ledger();
const at=(side,label,n,p)=>L.index.get(L.key({side,label,n,p}));
const basis=j=>L.states.map((_,i)=>[Number(i===j),0]);
const norm=a=>a.reduce((s,[r,i])=>s+r*r+i*i,0);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10, `${a} != ${b}`);
test("every allowed pair is reciprocal and preserves all ledger components",()=>{
  let pairs=0;for(let i=0;i<L.states.length;i++){const j=L.partner[i];if(j<0)continue;
    assert.equal(L.partner[j],i);assert.notEqual(i,j);assert.deepEqual(conserved(L.states[i]),conserved(L.states[j]));pairs++;
  }assert.ok(pairs>0);
});
test("energy and momentum resource refusal are distinct",()=>{
  for(const i of [at("A",0,0,[0,0,0]),at("A",0,3,[-2,0,0])]){
    assert.ok(Number.isInteger(i));assert.equal(L.partner[i],-1);assert.deepEqual(evolve(L,basis(i),Math.PI/2),basis(i));
  }
});
test("copper ledger transfer and inverse phase",()=>{
  for(const label of [0,1]){const a=at("A",label,2,[0,0,0]),b=at("B",label,1,[-1,0,0]);
    assert.equal(L.partner[a],b);const out=evolve(L,basis(a),Math.PI/2);near(out[b][0],0);near(out[b][1],-1);
    const back=evolve(L,out,-Math.PI/2);back.forEach(([r,i],j)=>{near(r,Number(j===a));near(i,0)});
  }
});
test("arbitrary complex vector norm and inverse, including unmatched states",()=>{
  const a=L.states.map((_,i)=>[Math.sin(i*0.81)/10,Math.cos(i*0.37)/10]);
  const out=evolve(L,a,0.793);near(norm(out),norm(a));const back=evolve(L,out,-0.793);
  back.forEach(([r,i],j)=>{near(r,a[j][0]);near(i,a[j][1])});
});
test("reverse resource boundary remains identity",()=>{
  const b=at("B",1,4,[0,0,0]);assert.equal(L.partner[b],-1);assert.deepEqual(evolve(L,basis(b),Math.PI/2),basis(b));
});
