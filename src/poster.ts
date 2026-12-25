import {displayDate,type Release} from "./catalog";

export const sizes = {"Landscape":[1280,720],"Portrait":[720,1280],"Square":[1080,1080]} as const;
export const looks = ["Premiere","Offset","Contact sheet"] as const;
export type Look = typeof looks[number];
export const duration=6;

function wrap(ctx:CanvasRenderingContext2D, text:string, width:number) {
  const words=text.trim().split(/\s+/).filter(Boolean);
  if(!words.length) return [""];
  const lines:string[]=[];
  let line="";
  for(const word of words){
    if(ctx.measureText(line+" "+word).width>width && line){ lines.push(line); line=""; }
    for(const letter of (line?" ":"")+word){
      if(ctx.measureText(line+letter).width>width){lines.push(line);line="";}
      line+=letter;
    }
  }
  return [...lines,line];
}
const grain=document.createElement("canvas");
grain.width=grain.height=220;
const texture=grain.getContext("2d")!;
const pixels=texture.createImageData(220,220);
for(let i=0;i<pixels.data.length;i+=4) {
  const value=Math.random()*255;
  pixels.data.set([value,value,value,255],i);
}
texture.putImageData(pixels,0,0);

export function paintPoster(canvas:HTMLCanvasElement,cover:HTMLImageElement,r:Release,accent:string,look:Look,seconds:number) {
  const ctx=canvas.getContext("2d")!;
  const {width:w,height:h}=canvas;
  const unit=Math.min(w,h), margin=unit*.075, progress=seconds/duration;
  const reveal=(at:number)=>1-(1-Math.min(1,Math.max(0,(seconds-at)/.85)))**3;
  const landscape=w>h;
  const offset=look==="Offset",strip=look==="Contact sheet";
  const ink=offset?"#111510":"#fff8e9";
  const header=r.status==="Released"?"NOW LIVE":r.status==="Scheduled"?"COMING SOON":"IN PRODUCTION";
  const camera=(x:number,y:number,width:number,height:number,focus:number)=>{
    const scale=Math.max(width/cover.width,height/cover.height)*(1.02+.105*progress);
    const sw=cover.width*scale,sh=cover.height*scale;
    ctx.save();
    ctx.beginPath();ctx.rect(x,y,width,height);ctx.clip();
    ctx.drawImage(cover,x+(width-sw)*focus,y+(height-sh)*.5,sw,sh);
    ctx.restore();
  };
  ctx.save();
  ctx.fillStyle=offset?accent:"#11110f";
  ctx.fillRect(0,0,w,h);
  if(offset){
    if(landscape) camera(w*.53,0,w*.47,h,.7);
    else camera(0,0,w,h*.46,.7);
  } else if(strip) {
    const size=w*.58, gap=unit*.018;
    for(let i=-1;i<=1;i++){
      const x=(w-size)/2+i*(size+gap)+(1-reveal(0))*w*.2;
      camera(x,h*.13,size,h*.41,.68+i*.22);
    }
    ctx.fillStyle="#eee7ce";
    for(let x=-18+Math.floor(progress*30);x<w;x+=unit*.045){
      for(const y of [.098,.555])ctx.fillRect(x,h*y,unit*.023,unit*.014);
    }
  } else {
    camera(0,0,w,h,.72);
    const dark=ctx.createLinearGradient(0,0,0,h);
    dark.addColorStop(0,"#06040285");dark.addColorStop(.27,"#100a051f");dark.addColorStop(.88,"#080504dd");dark.addColorStop(1,"#050403f2");
    ctx.fillStyle=dark;ctx.fillRect(0,0,w,h);
  }

  const x=strip?w/2:margin;
  const textWidth=offset&&landscape?w*.53-2*margin:w-2*margin;
  const maxHeight=strip?h*.205:offset&&!landscape?h*.24:h*.36;
  let size=unit*(offset?.116:strip?.103:.138);
  const title=offset?r.title.toUpperCase():r.title;
  let lines:string[];
  do {
    ctx.font=offset?'800 '+size+'px "DM Sans"':'italic '+size+'px "Instrument Serif",serif';
    lines=wrap(ctx,title,textWidth);
    if(lines.length*size*1.03<=maxHeight || size<=20) break;
    size-=2;
  }while(true);
  ctx.textAlign=strip?"center":"left";
  ctx.fillStyle=ink;
  ctx.textBaseline="middle";
  const baseline=h-(strip?.188:.21)*unit;
  lines.forEach((line,i)=>{
    const stage=reveal(.18+i*.105);
    ctx.globalAlpha=stage;
    ctx.fillText(line,x,baseline-(lines.length-i-.46)*size*1.02+(1-stage)*unit*.08,textWidth);
  });
  ctx.globalAlpha=reveal(.88);
  ctx.font='500 '+unit*.034+'px "DM Sans",sans-serif';
  ctx.fillText(r.credit||"Cutroom Studio",x,baseline+unit*.033,textWidth);
  ctx.globalAlpha=1;
  ctx.textAlign="left";
  ctx.font='bold '+unit*.024+'px monospace';
  ctx.fillStyle=offset&&!landscape?"#fffaf2":ink;
  const top=strip?h*.052:margin;
  if(offset&&!landscape){ctx.fillStyle="#0008";ctx.fillRect(0,0,w,top*1.85);ctx.fillStyle="#fffaf2";}
  ctx.fillText(r.format.toUpperCase(),margin,top,w*.35);
  ctx.textAlign="right";
  if(offset&&landscape){ctx.fillStyle="#111d";ctx.fillRect(w-margin-unit*.34,top-unit*.03,unit*.35,unit*.06);ctx.fillStyle="#fffaf2";}
  ctx.fillText(header,w-margin,top,w*.4);
  ctx.textAlign="left";
  ctx.fillStyle=offset?ink:accent;
  ctx.globalAlpha=reveal(1.1);
  ctx.fillRect(margin,h-margin-unit*.04,(w-2*margin)*reveal(.95),Math.max(2,unit*.002));
  ctx.fillText(displayDate(r.date).toUpperCase(),margin,h-margin,w*.38);
  ctx.textAlign="right";
  ctx.fillText((r.destination||"Cutroom Studio").toUpperCase(),w-margin,h-margin,w*.43);
  ctx.globalAlpha=.055;
  ctx.globalCompositeOperation="overlay";
  ctx.fillStyle=ctx.createPattern(grain,"repeat")!;
  ctx.translate(-Math.floor(seconds*18)%40*4,0);
  ctx.fillRect(0,0,w+220,h);
  ctx.restore();
}
