import {useState,useEffect,useRef} from "react";
import {ArrowLeft,Download,Pause,Play,Share2} from "lucide-react";
import {Modal,CloseButton} from "./components";
import {useCover,downloadBlob} from "./artDirection";
import {sizes,looks,duration,paintPoster,type Look} from "./poster";
import type {Release} from "./catalog";

type Ratio=keyof typeof sizes;
export default function Promo({release,back,close,launch=false}:{release:Release;back:()=>void;close:()=>void;launch?:boolean}){
  const {image,accent,style,error}=useCover(release.art);
  const [ratio,setRatio]=useState<Ratio>(launch?"Square":"Landscape");
  const [look,setLook]=useState<Look>("Premiere");
  const [playing,setPlaying]=useState(!launch&&!matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [recording,setRecording]=useState(false);
  const [time,setTime]=useState(launch||!playing?3:0);
  const [message,setMessage]=useState("");
  const [intro,setIntro]=useState(launch&&!matchMedia("(prefers-reduced-motion: reduce)").matches);
  const canvas=useRef<HTMLCanvasElement>(null);
  const skipBtn=useRef<HTMLButtonElement>(null);
  const cursor=useRef(time);
  const recorder=useRef<MediaRecorder|null>(null);
  const [width,height]=sizes[ratio];
  const supported=typeof MediaRecorder!=="undefined"&&typeof HTMLCanvasElement.prototype.captureStream==="function";
  function seek(value:number){cursor.current=value;setTime(value)}
  useEffect(()=>{
    if(!intro||!image)return;
    skipBtn.current?.focus();
    const timer=setTimeout(()=>setIntro(false),2650);
    return ()=>clearTimeout(timer);
  },[intro,image]);
  useEffect(()=>()=>{
    const capture=recorder.current;
    if(capture){
      capture.onstop=null;
      if(capture.state!=="inactive")capture.stop();
      capture.stream.getTracks().forEach(track=>track.stop());
    }
  },[]);
  useEffect(()=>{
    if(!image||!canvas.current)return;
    const surface=canvas.current;
    let request=0,previous=performance.now();
    function frame(now:number){
      const delta=Math.max(0,(now-previous)/1000);
      previous=now;
      if(playing){
        const next=cursor.current+delta;
        if(recording&&next>=duration) {
          seek(duration);
          setPlaying(false);
          if(recorder.current?.state==="recording")recorder.current.stop();
        } else seek(next%duration);
      }
      paintPoster(surface,image!,release,accent,look,cursor.current);
      if(playing)request=requestAnimationFrame(frame);
    }
    frame(previous);
    return ()=>cancelAnimationFrame(request);
  },[image,release,accent,ratio,look,playing,recording,playing?null:time]);
  function captureVideo(){
    const surface=canvas.current;
    if(!image||!surface||!supported)return;
    let stream:MediaStream|undefined;
    try{
      const mimeType=["video/mp4;codecs=avc1.42E01F","video/webm;codecs=vp9","video/webm;codecs=vp8","video/mp4","video/webm"].find(t=>MediaRecorder.isTypeSupported(t));
      paintPoster(surface,image,release,accent,look,0);
      stream=surface.captureStream(30);
      const capture=new MediaRecorder(stream,{...(mimeType?{mimeType}:{}),videoBitsPerSecond:6000000});
      recorder.current=capture;
      const parts:Blob[]=[];
      let failed=false;
      capture.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
      capture.onerror=()=>{failed=true};
      capture.onstop=()=>{
        capture.stream.getTracks().forEach(track=>track.stop());
        recorder.current=null;
        setPlaying(false);setRecording(false);
        if(failed||!parts.length){setMessage("Recording failed. Try another browser or download a still.");return}
        const type=parts[0].type||capture.mimeType;
        downloadBlob(new Blob(parts,{type}),release.title+"-"+ratio+(type.includes("mp4")?".mp4":".webm"));
        setMessage("Video exported");
      };
      capture.start();
      seek(0);setMessage("");setRecording(true);setPlaying(true);
    }catch{
      stream?.getTracks().forEach(track=>track.stop());
      setMessage("Video recording is unavailable in this browser. You can save a still.");
    }
  }
  async function card(share:boolean){
    if(!image)return;
    const still=document.createElement("canvas");
    still.width=width;still.height=height;
    paintPoster(still,image,release,accent,look,3.5);
    const blob=await new Promise<Blob|null>(resolve=>still.toBlob(resolve,"image/png"));
    if(!blob){setMessage("Couldn’t create that image.");return}
    const name=release.title+"-announcement.png";
    const files=[new File([blob],name,{type:"image/png"})];
    if(share&&navigator.canShare?.({files})){
      try{await navigator.share({files,title:release.title});return}
      catch(e){if(e instanceof Error&&e.name==="AbortError")return}
    }
    downloadBlob(blob,name);
    setMessage("Announcement card downloaded");
  }
  return <Modal title={launch?"Release announcement":"Promo studio"} close={close} className="promo-modal">
    <div className="theme" style={style}>
      {intro&&image&&<div className="launch-screen"><img src={image.src} alt=""/><div><span>NOW LIVE</span><h2>{release.title}</h2></div><button ref={skipBtn} className="secondary" onClick={()=>setIntro(false)}>Skip</button></div>}
      <div className="modal-heading" inert={intro&&!!image}><button className="icon-button" aria-label="Back to release" onClick={back}><ArrowLeft size={16}/></button><h2>{launch?"Release announcement":"Promo studio"}</h2><CloseButton action={close}/></div>
      <div className="promo-grid" inert={intro&&!!image}>
        <div className="monitor">
          <div className="picture"><canvas ref={canvas} aria-label="Promo preview" width={width} height={height}/></div>
          <div className="transport"><button disabled={recording} className="icon-button" aria-label={playing?"Pause preview":"Play preview"} onClick={()=>setPlaying(!playing)}>{playing?<Pause size={15}/>:<Play size={15}/>}</button>
          <input id="promo-time" name="promo-time" type="range" aria-label="Promo position" min="0" max={duration} step=".01" value={time} disabled={recording} onChange={e=>{setPlaying(false);seek(Number(e.target.value))}}/><time>{time.toFixed(1)} / 6s</time></div>
        </div>
        <div className="promo-settings"><h3>{release.title}</h3>
          <fieldset disabled={recording}><legend>Template</legend>{looks.map(l=><button key={l} aria-pressed={look===l} onClick={()=>setLook(l)}>{l}</button>)}</fieldset>
          <fieldset disabled={recording}><legend>Canvas</legend>{(Object.keys(sizes) as Ratio[]).map((f,i)=><button key={f} aria-pressed={ratio===f} onClick={()=>setRatio(f)}>{f}<span>{["16:9","9:16","1:1"][i]}</span></button>)}</fieldset>
          <p>{width} × {height} · 6 seconds · Silent</p>
          <button className="primary" disabled={recording||!image||!supported} onClick={captureVideo}><Download size={16}/>{recording?"Exporting "+Math.floor(time/duration*100)+"%":"Export video"}</button>
          <div className="share-row"><button className="secondary" disabled={recording||!image} onClick={()=>card(false)}>Save card</button>
          {typeof navigator.share==="function"&&<button className="secondary" disabled={recording||!image} onClick={()=>card(true)}><Share2 size={14}/>Share</button>}</div>
          <p role="status">{error?"Cover unavailable":!supported?"Video export needs a browser with canvas recording.":message}</p>
        </div>
      </div>
    </div>
  </Modal>
}
