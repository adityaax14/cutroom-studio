import {useEffect,useRef,useState} from "react";
import {Play,Pause,SkipBack,SkipForward,Upload,Film,Repeat,ArrowUpRight,Volume2} from "lucide-react";
import {artwork,collectionOf,type Release} from "./catalog";
import {useCover} from "./artDirection";
import Deck,{type Medium} from "./Deck";

function formatTime(seconds:number){
 return Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0");
}
function makePeaks(buffer:AudioBuffer) {
 const samples=buffer.getChannelData(0);
 const step=Math.ceil(samples.length/200);
 const peaks=Array.from({length:200},(_,i)=>{
   let peak=0;
   for(let j=i*step;j<Math.min((i+1)*step,samples.length);j+=Math.max(1,Math.floor(step/1200)))peak=Math.max(peak,Math.abs(samples[j]));
   return peak;
 });
 const top=Math.max(.001,...peaks);
 return peaks.map(peak=>peak/top);
}
function connectPlayer(element:HTMLAudioElement){
 const ctx=new AudioContext();
 const source=ctx.createMediaElementSource(element);
 const high=ctx.createBiquadFilter(),low=ctx.createBiquadFilter();
 high.type="highpass";low.type="lowpass";
 const gain=ctx.createGain();
 const splitter=ctx.createChannelSplitter(2);
 source.connect(high).connect(low).connect(gain);
 gain.connect(ctx.destination);gain.connect(splitter);
 const meters=[0,1].map(channel=>{
   const analyser=ctx.createAnalyser();analyser.fftSize=1024;splitter.connect(analyser,channel);
   return analyser;
 });
 return {ctx,high,low,gain,meters};
}
type Props={releases:Release[];id:string;select:(id:string)=>void;playing:boolean;setPlaying:(playing:boolean)=>void;covered:boolean;open:(id:string)=>void;promo:(id:string)=>void;timeline:()=>void};
export default function Studio(props:Props){
 const release=props.releases.find(r=>r.id===props.id)??props.releases.find(r=>collectionOf(r.format)==="Music")??props.releases[0];
 if(!release)return <p>Add a release to start using the studio.</p>;
 return <Desk {...props} release={release}/>;
}
function Desk({releases,select,release,playing,setPlaying,covered,open,promo,timeline}:Props&{release:Release}){
 const {style,accent}=useCover(release.art);
 const [medium,setMedium]=useState<Medium>(collectionOf(release.format)==="Film"?"Film reel":"Vinyl");
 const [file,setFile]=useState<File>();
 const [src,setSrc]=useState("");
 const [duration,setDuration]=useState(0);
 const [position,setPosition]=useState(0);
 const [volume,setVolume]=useState(70);
 const [bassCut,setBassCut]=useState(false);
 const [lofi,setLofi]=useState(false);
 const [loop,setLoop]=useState(false);
 const [problem,setProblem]=useState("");
 const [peaks,setPeaks]=useState<number[]>([]);
 const audio=useRef<HTMLAudioElement>(null);
 const meter=useRef<HTMLDivElement>(null);
 const graph=useRef<ReturnType<typeof connectPlayer>|null>(null);
 const index=releases.indexOf(release);
 function changeRelease(r:Release){
    select(r.id);
    setMedium(collectionOf(r.format)==="Film"?"Film reel":"Vinyl");
 }
 function applySound(){
   if(!graph.current)return;
   const {ctx,high,low,gain}=graph.current;
   high.frequency.setTargetAtTime(bassCut?260:15,ctx.currentTime,.015);
   low.frequency.setTargetAtTime(lofi?2400:21000,ctx.currentTime,.015);
   gain.gain.setTargetAtTime(volume/100,ctx.currentTime,.012);
 }
 useEffect(applySound,[bassCut,lofi,volume]);
 useEffect(()=>{
   const el=audio.current!;
   return ()=>{el.pause();graph.current?.ctx.close();graph.current=null;setPlaying(false)};
 },[setPlaying]);
 useEffect(()=>{
   const url=file?URL.createObjectURL(file):import.meta.env.BASE_URL+"studio/pulse.mp3";
   setPosition(0);setDuration(0);setPlaying(false);setPeaks([]);setProblem("");setSrc(url);
   const controller=new AbortController();
   let active=true;
   async function decode(){
     const bytes=file?await file.arrayBuffer():await fetch(url,{signal:controller.signal}).then(r=>r.arrayBuffer());
     if(!active)return;
     const offline=new OfflineAudioContext(1,1,16000);
     const buffer=await offline.decodeAudioData(bytes);
     if(active)setPeaks(makePeaks(buffer));
   }
   decode().catch(()=>{if(active)setProblem("Waveform unavailable for this file.")});
   return ()=>{active=false;controller.abort();if(file)URL.revokeObjectURL(url)};
 },[file,setPlaying]);
 useEffect(()=>{if(covered)audio.current?.pause()},[covered]);
 useEffect(()=>{
   if(!playing||!graph.current)return;
   const graphRef=graph.current;
   const data=new Float32Array(1024);
   let raf=0;
   const update=()=>{
     const bars=meter.current?.children;
     graphRef.meters.forEach((analyser,i)=>{
       analyser.getFloatTimeDomainData(data);
       let sum=0;for(const sample of data)sum+=sample*sample;
       const db=10*Math.log10(sum/data.length+1e-8);
       const level=Math.max(0,Math.min(1,(db+55)/52));
       (bars?.[i] as HTMLElement)?.style.setProperty("--level",String(level));
     });
     raf=requestAnimationFrame(update);
   };
   update();return ()=>cancelAnimationFrame(raf);
 },[playing]);
 async function toggle(){
   const el=audio.current!;
   if(!el.paused){el.pause();return}
   try{
     graph.current??=connectPlayer(el);applySound();
     await graph.current.ctx.resume();
     await el.play();
   }catch{setProblem("Playback failed. Try an MP3 or WAV file.")}
 }
 function seek(value:number){if(audio.current&&duration){audio.current.currentTime=Math.min(duration,Math.max(0,value));setPosition(audio.current.currentTime)}}
 const shortcuts=useRef({toggle,seek,covered});
 shortcuts.current={toggle,seek,covered};
 useEffect(()=>{
   function key(e:KeyboardEvent){
     const state=shortcuts.current;
     if(state.covered||e.ctrlKey||e.metaKey||e.altKey||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement)return;
     if(e.code==="Space"&&!(e.target instanceof HTMLElement&&e.target.closest("button,[role='button']"))){e.preventDefault();void state.toggle()}
     if(e.key.toLowerCase()==="l")setLoop(old=>!old);
     if(e.key.toLowerCase()==="j")state.seek((audio.current?.currentTime??0)-5);
     if(e.key.toLowerCase()==="k")void state.toggle();
   }
   document.addEventListener("keydown",key);return()=>document.removeEventListener("keydown",key);
 },[]);
 return <div className="studio theme" style={style}>
   <div className="studio-bar"><img src={artwork(release.art)} alt=""/>
     <select id="studio-release" name="studio-release" aria-label="Studio release" value={release.id} onChange={e=>changeRelease(releases.find(r=>r.id===e.target.value)!)}>{releases.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select>
     <button className="secondary" onClick={()=>open(release.id)}>Details <ArrowUpRight size={14}/></button>
     <button className="primary" onClick={()=>promo(release.id)}><Film size={15}/>Make promo</button>
   </div>
   <div className="desk">
     <section className="turntable">
       <div className="medium-tabs">{(["Vinyl","Cassette","Film reel"] as const).map(m=><button aria-pressed={medium===m} key={m} onClick={()=>setMedium(m)}>{m}</button>)}</div>
       <Deck medium={medium} release={release} accent={accent} playing={playing} action={()=>medium==="Film reel"?promo(release.id):toggle()}/>
       <div className="deck-caption"><span>Drag to rotate · {medium==="Film reel"?"Tap for teaser":"Tap to play"}</span>{medium==="Film reel"&&<button onClick={timeline}>Timeline ↗</button>}</div>
     </section>
     <section className="mixer">
       <div className="meter-label"><span>STEREO OUT</span><span>{playing?"PLAY":"STANDBY"}</span></div>
       <div className={"vu"+(playing?" running":"")} ref={meter}><div/><div/></div>
       <div className="meter-label"><span>−55</span><span>−30</span><span>−12</span><span>−6</span><span>0 dB</span></div>
       <div className="hardware">
         <div className="knob-col">
           <label className="knob" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.dataset.dragY=String(e.clientY);e.currentTarget.dataset.initial=String(volume)}}
           onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))setVolume(Math.min(100,Math.max(0,Math.round(Number(e.currentTarget.dataset.initial)+Number(e.currentTarget.dataset.dragY)-e.clientY))))}}>
             <input id="studio-volume" name="studio-volume" type="range" aria-label="Volume" value={volume} onChange={e=>setVolume(Number(e.target.value))}/>
             <span style={{transform:"rotate("+(volume*2.7-135)+"deg)"}}/>
           </label>
           <div><Volume2 size={13}/> {volume}%</div>
         </div>
         <div className="switches">
           <button role="switch" aria-checked={bassCut} onClick={()=>setBassCut(!bassCut)}><i/>Bass cut</button>
           <button role="switch" aria-checked={lofi} onClick={()=>setLofi(!lofi)}><i/>Lo-fi</button>
         </div>
       </div>
       <div className="source"><span>{file?file.name:"Pulse · Demo mix"}</span>
         <label className="secondary"><Upload size={14}/>Load audio<input id="studio-audio-file" name="studio-audio-file" type="file" accept="audio/*" aria-label="Load audio" onChange={e=>{const chosen=e.target.files?.[0];if(chosen){audio.current?.pause();setFile(chosen)}e.target.value=""}}/></label>
       </div>
       {file&&<button className="text-button" onClick={()=>setFile(undefined)}>Restore demo</button>}
       {problem&&<p role="alert">{problem}</p>}
     </section>
   </div>
   <section className="studio-player">
     <audio ref={audio} preload="auto" src={src||undefined} loop={loop} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)}
       onTimeUpdate={e=>setPosition(e.currentTarget.currentTime)} onLoadedMetadata={e=>setDuration(e.currentTarget.duration)}
       onError={()=>setProblem("Audio unavailable. Load a playable audio file.")}/>
     <div className="wave">
       {peaks.map((peak,i)=><i key={i} className={i/200<position/duration?"past":""} style={{height:Math.max(4,peak*100)+"%"}}/>)}
       <input id="studio-seek" name="studio-seek" aria-label="Seek mix" type="range" min="0" max={duration||1} step=".01" value={position} onChange={e=>seek(Number(e.target.value))}/>
     </div>
     <div className="player-bottom">
       <time>{formatTime(position)} / {formatTime(duration)}</time>
       <div className="player-buttons">
         <button className="icon-button" aria-label="Previous release" onClick={()=>changeRelease(releases[(index+releases.length-1)%releases.length])}><SkipBack size={17}/></button>
         <button className="primary" aria-label={playing?"Pause mix":"Play mix"} onClick={toggle}>{playing?<Pause size={20}/>:<Play size={20}/>}</button>
         <button className="icon-button" aria-label="Next release" onClick={()=>changeRelease(releases[(index+1)%releases.length])}><SkipForward size={17}/></button>
         <button className="icon-button" aria-label="Loop mix" aria-pressed={loop} onClick={()=>setLoop(!loop)}><Repeat size={17}/></button>
       </div>
       <small>J −5s · K Play / pause · L Loop</small>
     </div>
   </section>
 </div>
}
