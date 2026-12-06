// Fictional finite one-occupancy extension of P5; no physical experimental claim.
export function ledger() {
  const states=[];
  for(const side of ["A","B"]) for(const label of [0,1])
    for(let n=0;n<=4;n++) for(let x=-2;x<=2;x++)
    for(let y=-2;y<=2;y++) for(let z=-2;z<=2;z++)
      if(Math.abs(x)+Math.abs(y)+Math.abs(z)<=n)
        states.push({side,label,n,p:[x,y,z]});
  const key=s=>JSON.stringify([s.side,s.label,s.n,...s.p]);
  const index=new Map(states.map((s,i)=>[key(s),i]));
  const partner=states.map(s=>{
    const d=s.side==="A"?-1:1;
    return index.get(key({side:s.side==="A"?"B":"A",label:s.label,n:s.n+d,p:[s.p[0]+d,s.p[1],s.p[2]]}))??-1;
  });
  return {states,partner,key,index};
}
export function conserved(s) {
  const b=Number(s.side==="B");
  return [s.n+2+b,s.p[0]+b,s.p[1],s.p[2],s.label];
}
export function evolve(ledger, amplitudes, theta) {
  if(!Number.isFinite(theta)||amplitudes.length!==ledger.states.length) throw Error("invalid gate input");
  const c=Math.cos(theta),s=Math.sin(theta);
  return amplitudes.map(([r,i],j)=>{
    const k=ledger.partner[j];
    if(k===-1)return [r,i];
    const [R,I]=amplitudes[k];
    return [c*r+s*I,c*i-s*R];
  });
}
