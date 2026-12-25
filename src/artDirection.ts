import { useEffect, useState, type CSSProperties } from "react";
import { artwork } from "./catalog";

const palettes = new Map<string,string>();

export const artWaves: Record<string, { primary: string; secondary: string; aura: string }> = {
  "last-transmission": { primary: "#ff955f", secondary: "#e6487a", aura: "#ffd07b" },
  "velvet-static": { primary: "#c084fc", secondary: "#f43f8e", aura: "#60a5fa" },
  "stillwater": { primary: "#4ee6b8", secondary: "#38bdf8", aura: "#99f6e4" },
  "golden-hour": { primary: "#fbbf24", secondary: "#f97316", aura: "#fde68a" },
  "neon-afterimage": { primary: "#22d3ee", secondary: "#fb7185", aura: "#818cf8" },
  "dune-studies": { primary: "#f59e8b", secondary: "#c084fc", aura: "#fde0c2" },
  "tidal-memory": { primary: "#93c5fd", secondary: "#67e8f9", aura: "#e2e8f0" },
  "green-room": { primary: "#a3e635", secondary: "#2dd4bf", aura: "#d9f99d" },
  "blue-distance": { primary: "#60a5fa", secondary: "#a78bfa", aura: "#bae6fd" },
  "lunar-phase": { primary: "#a78bfa", secondary: "#f472b6", aura: "#7dd3fc" },
};

export function artThemeStyle(art: string): CSSProperties {
  const wave = artWaves[art] ?? { primary: "#ff955f", secondary: "#c084fc", aura: "#4ee6b8" };
  return {
    "--wave-1": wave.primary,
    "--wave-2": wave.secondary,
    "--wave-3": wave.aura,
  } as CSSProperties;
}

// Favor the most common vivid midtones over black backgrounds and white highlights.
function sampleAccent(image: HTMLImageElement) {
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=40;
  const ctx=canvas.getContext("2d")!;
  ctx.drawImage(image,0,0,40,40);
  const {data}=ctx.getImageData(0,0,40,40);
  const buckets= Array.from({length:24},()=>({weight:0,saturation:0}));
  for(let i=0;i<data.length;i+=4){
    const r=data[i],g=data[i+1],b=data[i+2];
    const max=Math.max(r,g,b), min=Math.min(r,g,b), spread=max-min;
    if(spread<12 || max<35) continue;
    const hue=max===r?(g-b)/spread:max===g?2+(b-r)/spread:4+(r-g)/spread;
    const bucket=buckets[Math.round((hue+6)*4)%24];
    bucket.weight+=spread;
    bucket.saturation+=spread*spread/max;
  }
  const best=buckets.reduce((a,b)=>a.weight>=b.weight?a:b);
  if(!best.weight) return "#b9ceda";
  const saturation=Math.min(95,40+best.saturation/best.weight*62);
  return "hsl("+buckets.indexOf(best)*15+" "+saturation+"% 72%)";
}

export function useCover(art:string) {
  const [loaded,setLoaded]=useState<{name:string;image:HTMLImageElement}|null>(null);
  const [error,setError]=useState(false);
  useEffect(()=>{
    const image=new Image();
    setError(false);
    image.onload=()=>{
      if(!palettes.has(art)) palettes.set(art,sampleAccent(image));
      setLoaded({name:art,image});
    };
    image.onerror=()=>setError(true);
    image.src=artwork(art);
    return ()=>{image.onload=image.onerror=null};
  },[art]);
  const accent=palettes.get(art)??"#ff955f";
  return {image:loaded?.name===art?loaded.image:null,accent,error,style:{"--key":accent} as CSSProperties};
}

export function downloadBlob(blob:Blob,name:string) {
  const url=URL.createObjectURL(blob);
  const link=document.createElement("a");
  link.href=url;
  link.download=name.replace(/[\\/:*?"<>|]/g,"-");
  link.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),60000);
}
