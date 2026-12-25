import {useLayoutEffect,useRef,useState,type PointerEvent} from "react";
import {ChevronLeft,ChevronRight,Minus,Plus,CalendarDays,Crosshair,ArrowUpRight} from "lucide-react";
import {artwork,collectionOf,displayDate,localDay,parseDay,type Release} from "./catalog";
import {artThemeStyle} from "./artDirection";
import {Badge,FormatIcon,Modal,CloseButton} from "./components";

function shift(day:string,offset:number){
 const d=parseDay(day);d.setDate(d.getDate()+offset);return localDay(d);
}
const daysBetween=(first:string,second:string)=>Math.round((parseDay(second).getTime()-parseDay(first).getTime())/86400000);
const dayCount=43;
type Move={release:Release;date:string};
type CueScope="All"|"In reel"|"Upcoming"|"Past";

export default function Timeline({releases,open,move}:{releases:Release[];open:(id:string)=>void;move:(id:string,date:string)=>boolean}){
 const today=localDay(new Date());
 const [anchor,setAnchor]=useState(today);
 const [zoom,setZoom]=useState(92);
 const [kind,setKind]=useState<"All"|"Film"|"Music">("All");
 const [cueScope,setCueScope]=useState<CueScope>("All");
 const [targetId,setTargetId]=useState<string|null>(null);
 const [drag,setDrag]=useState<Move|null>(null);
 const [pending,setPending]=useState<Move|null>(null);
 const [error,setError]=useState(false);
 const strip=useRef<HTMLDivElement>(null);
 const origin=useRef<{x:number;scroll:number;id:number;start:string;moved:boolean}|null>(null);
 const start=shift(anchor,-21);
 const end=shift(anchor,21);
 const scoped=releases.filter(r=>kind==="All"||collectionOf(r.format)===kind);
 const frameWidth=Math.min(204,Math.max(132,zoom*1.96));
 const laneEnds:number[]=[];
 const frames=[...scoped].sort((a,b)=>a.date.localeCompare(b.date)).filter(r=>r.date>=start&&r.date<=end).map(release=>{
   const x=daysBetween(start,release.date)*zoom;
   let lane=laneEnds.findIndex(edge=>edge+10<=x);
   if(lane<0)lane=laneEnds.length;
   laneEnds[lane]=x+frameWidth;
   return {release,lane,x};
 });
 const lanes=Math.max(2,laneEnds.length);
 const todayIndex=daysBetween(start,today);
 const pastWidth=Math.max(0,Math.min(dayCount,todayIndex))*zoom;
 const center=()=>{if(strip.current)strip.current.scrollLeft=Math.max(0,21*zoom-strip.current.clientWidth*.35)};
 useLayoutEffect(center,[anchor,zoom]);
 function jump(day:string,highlightId?:string){
   if(highlightId)setTargetId(highlightId);
   if(day===anchor)center();else setAnchor(day);
   strip.current?.scrollIntoView({behavior:"smooth",block:"nearest"});
 }
 function dragPosition(event:PointerEvent){
   const ref=origin.current;
   const view=strip.current;
   if(!ref||ref.id!==event.pointerId||!view)return;
   const box=view.getBoundingClientRect();
   if(event.clientX<box.left+18)view.scrollLeft-=12;
   if(event.clientX>box.right-18)view.scrollLeft+=12;
   const rawDelta=event.clientX-ref.x+view.scrollLeft-ref.scroll;
   if(Math.abs(event.clientX-ref.x)>6)ref.moved=true;
   const offset=Math.round(rawDelta/zoom);
   const rawDate=shift(ref.start,offset);
   if(rawDate<start)return start;
   if(rawDate>end)return end;
   return rawDate;
 }
 function preview(release:Release,date:string){setError(false);setPending({release,date})}
 function relLabel(date:string){
   const diff=daysBetween(today,date);
   if(diff===0)return "Today";
   if(diff===1)return "Tomorrow";
   if(diff===-1)return "Yesterday";
   return diff>0?`+${diff}d`:`${diff}d`;
 }
 const sorted=[...scoped].sort((a,b)=>a.date.localeCompare(b.date));
 const cues=sorted.filter(r=>{
   if(cueScope==="In reel")return r.date>=start&&r.date<=end;
   if(cueScope==="Upcoming")return r.date>=today;
   if(cueScope==="Past")return r.date<today;
   return true;
 });
 return <section className="timeline">
   <div className="timeline-toolbar">
     <div className="tl-nav">
       <button className="icon-button" aria-label="Previous two weeks" onClick={()=>jump(shift(anchor,-14))}><ChevronLeft size={17}/></button>
       <button className="secondary" onClick={()=>jump(today)}>Today</button>
       <button className="icon-button" aria-label="Next two weeks" onClick={()=>jump(shift(anchor,14))}><ChevronRight size={17}/></button>
       <span className="tl-window">{parseDay(start).toLocaleDateString("en-US",{month:"short",day:"numeric"})} – {parseDay(end).toLocaleDateString("en-US",{month:"short",day:"numeric"})} · {frames.length} in reel</span>
     </div>
     <div className="tl-mid">
       <div className="cal-filter" role="group" aria-label="Filter timeline by type">
         {(["All","Film","Music"] as const).map(item=>(
           <button key={item} type="button" aria-pressed={kind===item} onClick={()=>setKind(item)}>{item}</button>
         ))}
       </div>
       <label className="jump-day"><CalendarDays size={15}/><input id="timeline-date" name="timeline-date" aria-label="Go to date" type="date" min="0001-02-01" max="9999-11-30" value={anchor} onChange={e=>{if(e.target.value&&e.target.validity.valid)jump(e.target.value)}}/></label>
     </div>
     <div className="tl-zoom">
       <button className="icon-button" aria-label="Zoom out" disabled={zoom<=64} onClick={()=>setZoom(zoom-14)}><Minus size={15}/></button>
       <span>{zoom}px</span>
       <button className="icon-button" aria-label="Zoom in" disabled={zoom>=148} onClick={()=>setZoom(zoom+14)}><Plus size={15}/></button>
     </div>
   </div>
   <div className="strip-scroll" ref={strip} tabIndex={0} aria-label="Release timeline">
     <div className="film-strip" style={{width:dayCount*zoom+frameWidth,height:lanes*178+94,backgroundSize:zoom+"px 100%"}}>
       {pastWidth>0&&<div className="reel-past" style={{width:pastWidth}} aria-hidden="true"/>}
       {Array.from({length:dayCount},(_,i)=>{
         const date=shift(start,i);
         const d=parseDay(date);
         const label=date===today?"TODAY":d.toLocaleDateString("en-US",{day:"numeric",month:"short"});
         return <time key={date} dateTime={date} className={"ruler-day"+(date===today?" playhead":"")} style={{left:i*zoom,width:zoom}}>{label}<small>{String(i).padStart(2,"0")}:00:00</small></time>
       })}
       {Array.from({length:lanes},(_,i)=><div key={i} className="film-lane" style={{top:58+i*178}}/>)}
       {frames.map(({release:r,lane,x})=>{
         const moving=drag?.release.id===r.id;
         const target=targetId===r.id;
         return <button key={r.id} className={"film-frame"+(moving?" dragging":"")+(target?" is-target":"")} style={{...artThemeStyle(r.art),top:78+178*lane,width:frameWidth,left:moving?daysBetween(start,drag.date)*zoom:x}} aria-label={"Open "+r.title+", "+displayDate(r.date)}
          onPointerDown={e=>{if(e.button!==0||!strip.current)return;e.currentTarget.setPointerCapture(e.pointerId);origin.current={x:e.clientX,scroll:strip.current.scrollLeft,start:r.date,id:e.pointerId,moved:false}}}
          onPointerMove={e=>{const date=dragPosition(e);if(date)setDrag({release:r,date})}}
          onPointerCancel={()=>{origin.current=null;setDrag(null)}}
          onPointerUp={e=>{const wasMoved=origin.current?.moved;const date=dragPosition(e);origin.current=null;setDrag(null);if(date&&date!==r.date)preview(r,date);else if(date&&!wasMoved)open(r.id)}}
          onClick={e=>{if(e.detail===0)open(r.id)}}
          onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();preview(r,shift(r.date,e.key==="ArrowLeft"?-1:1))}}}>
           <span className="frame-media">
             <img src={artwork(r.art)} width={200} height={110} alt="" draggable={false}/>
             <span className="frame-chip"><FormatIcon format={r.format} size={11}/>{r.format}</span>
           </span>
           <strong>{r.title}</strong>
           <span className="frame-foot">
             <span>{displayDate(moving?drag.date:r.date)}</span>
             <em>{relLabel(moving?drag.date:r.date)}</em>
           </span>
         </button>
       })}
     </div>
   </div>
   <div className="cue-deck">
     <div className="cue-head">
       <div>
         <h2>Cue sheet</h2>
         <span>{cues.length} {cues.length===1?"release":"releases"} · Click Locate to center reel</span>
       </div>
       <div className="cal-filter" role="group" aria-label="Filter cue sheet">
         {(["All","In reel","Upcoming","Past"] as const).map(scope=>(
           <button key={scope} type="button" aria-pressed={cueScope===scope} onClick={()=>setCueScope(scope)}>{scope}</button>
         ))}
       </div>
     </div>
     {cues.length===0&&<p className="cue-empty">No releases match this window.</p>}
     <div className="cue-grid">
       {cues.map(r=>(
         <article className={"cue-card"+(targetId===r.id?" is-target":"")} style={artThemeStyle(r.art)} key={r.id}>
           <div className="cue-main">
             <button type="button" className="cue-open" onClick={()=>open(r.id)}>
               <img src={artwork(r.art)} width={52} height={52} alt="" loading="lazy"/>
               <span className="cue-info">
                 <span className="cue-kicker"><FormatIcon format={r.format} size={11}/>{r.format}<b>{relLabel(r.date)}</b></span>
                 <strong>{r.title}</strong>
                 <small>{r.credit||"Studio release"}</small>
               </span>
             </button>
             <Badge status={r.status}/>
           </div>
           <div className="cue-actions">
             <button type="button" className="card-chip" onClick={()=>jump(r.date,r.id)}><Crosshair size={12}/>Locate</button>
             <button type="button" className="card-chip" aria-label={"Reschedule "+r.title} onClick={()=>preview(r,r.date)}><CalendarDays size={12}/>{displayDate(r.date)}</button>
             <button type="button" className="card-chip" aria-label={"Open "+r.title} onClick={()=>open(r.id)}>Open <ArrowUpRight size={11}/></button>
           </div>
         </article>
       ))}
     </div>
   </div>
   {pending&&<Modal title="Reschedule release" close={()=>setPending(null)} className="filter-modal">
     <div className="modal-heading"><div><span className="modal-kicker">TIMELINE MOVE</span><h2>Reschedule release</h2></div><CloseButton action={()=>setPending(null)}/></div>
     <form className="editor" style={artThemeStyle(pending.release.art)} onSubmit={e=>{e.preventDefault();if(move(pending.release.id,pending.date)){jump(pending.date,pending.release.id);setPending(null)}else setError(true)}}>
       <div className="reschedule-card">
         <img src={artwork(pending.release.art)} width={44} height={44} alt=""/>
         <div>
           <strong>{pending.release.title}</strong>
           <span>{pending.release.format} · {displayDate(pending.release.date)}</span>
         </div>
       </div>
       <label>New release date<input id="reschedule-date" name="reschedule-date" type="date" required min="0001-01-01" max="9999-12-31" value={pending.date} onChange={e=>setPending({...pending,date:e.target.value})}/></label>
       {pending.release.status==="Released"&&pending.date>today&&<p className="date-note">Future date selected — saving will switch status from Released to Scheduled.</p>}
       {pending.release.status==="Scheduled"&&pending.date<today&&<p className="date-note">Past date selected — saving will switch status from Scheduled to In production.</p>}
       {error&&<p role="alert">This move couldn’t be saved. Check browser storage.</p>}
       <div className="form-actions"><button className="secondary" type="button" onClick={()=>setPending(null)}>Cancel</button><button className="primary" disabled={pending.date===pending.release.date}>Save date</button></div>
     </form>
   </Modal>}
 </section>
}
