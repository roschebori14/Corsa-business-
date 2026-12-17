// Small dependency-free SVG bar chart used by the super admin growth tab.
export default function Bars({series,field,color='#7ccdb8',label,format=v=>v}){
  const W=320,H=120,pad={l:4,r:4,t:8,b:18};
  const max=Math.max(1,...series.map(d=>d[field]||0));
  const bw=(W-pad.l-pad.r)/series.length;
  const total=series.reduce((n,d)=>n+(d[field]||0),0);
  const every=Math.ceil(series.length/5);
  const lab=k=>new Date(k+'T00:00:00Z').toLocaleDateString(undefined,{day:'numeric',month:'short',timeZone:'UTC'});
  return <figure className="sx-chart"><figcaption><span>{label}</span><b>{format(total)}</b></figcaption>
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: ${format(total)}`}>
      <line x1={pad.l} x2={W-pad.r} y1={H-pad.b} y2={H-pad.b} stroke="#dce6e4"/>
      {series.map((d,i)=>{const h=((d[field]||0)/max)*(H-pad.t-pad.b);return <rect key={d.date} x={pad.l+i*bw+bw*.15} width={Math.max(2,bw*.7)} y={H-pad.b-h} height={Math.max(d[field]?2:0,h)} rx="2" fill={color}><title>{lab(d.date)}: {format(d[field]||0)}</title></rect>})}
      {series.map((d,i)=>i%every===0&&<text key={'t'+d.date} x={pad.l+i*bw+bw/2} y={H-4} fontSize="9" textAnchor="middle" fill="#738588">{lab(d.date)}</text>)}
    </svg></figure>;
}
