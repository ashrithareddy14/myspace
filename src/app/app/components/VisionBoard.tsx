'use client';

import {useEffect,useRef,useState,type ChangeEvent} from 'react';
import {ImagePlus,Maximize,Pause,Play,Trash2} from 'lucide-react';
import useRecords from './useRecords';
import {bucket} from './Certificate';
import type {AppRecord} from './SectionManager';

const allowed=['image/png','image/jpeg','image/webp','image/gif'];
type Kind='vision'|'original';
const kindOf=(record:AppRecord):Kind=>record.payload.status==='original'?'original':'vision';
const names:Record<Kind,string>={vision:'My vision',original:'Me today'};

export default function VisionBoard({initialRecords,loadError}:{initialRecords:AppRecord[];loadError:string}){
  const {supabase,records,error,setError,add,remove}=useRecords('vision-board',initialRecords,loadError);
  const [sources,setSources]=useState<Record<string,string>>({});
  const [index,setIndex]=useState(0);
  const [playing,setPlaying]=useState(true);
  const [seconds,setSeconds]=useState(6);
  const [busy,setBusy]=useState<Kind|''>('');
  const stage=useRef<HTMLDivElement>(null);
  const loaded=useRef<Record<string,string>>({});

  // Uploaded pictures are private, so they are fetched through the signed-in session.
  useEffect(()=>{
    records.forEach(async record=>{
      const {file_path:path,link}=record.payload;
      if(loaded.current[record.id]!==undefined||(!path&&!link))return;
      loaded.current[record.id]=link??'';
      if(path){
        const {data}=await supabase.storage.from(bucket).download(path);
        if(!data){delete loaded.current[record.id];return}
        loaded.current[record.id]=URL.createObjectURL(data);
      }
      setSources(current=>({...current,[record.id]:loaded.current[record.id]}));
    });
  },[records,supabase]);
  useEffect(()=>()=>{Object.values(loaded.current).forEach(url=>{if(url.startsWith('blob:'))URL.revokeObjectURL(url)});loaded.current={}},[]);

  // Slides alternate: vision, today, vision, today.
  const pictures=records.filter(record=>record.payload.file_path||record.payload.link).sort((a,b)=>a.created_at.localeCompare(b.created_at));
  const visions=pictures.filter(record=>kindOf(record)==='vision'),originals=pictures.filter(record=>kindOf(record)==='original');
  const slides=visions.length&&originals.length
    ?Array.from({length:Math.max(visions.length,originals.length)},(_,step)=>[visions[step%visions.length],originals[step%originals.length]]).flat()
    :pictures;
  const current=slides.length?index%slides.length:0;
  const shown=slides[current];

  useEffect(()=>{
    if(!playing||slides.length<2)return;
    const timer=window.setTimeout(()=>setIndex(value=>value+1),seconds*1000);
    return ()=>window.clearTimeout(timer);
  },[playing,seconds,index,slides.length]);

  async function upload(kind:Kind,event:ChangeEvent<HTMLInputElement>){
    const input=event.currentTarget,file=input.files?.[0];
    input.value='';
    if(!file)return;
    if(!allowed.includes(file.type)||file.size>20*1024*1024){setError('Choose a PNG, JPG, WEBP or GIF under 20 MB.');return}
    setBusy(kind);setError('');
    const {data:{session}}=await supabase.auth.getSession();
    if(!session){setError('Please sign in again.');setBusy('');return}
    const path=`${session.user.id}/vision/${Date.now()}-${file.name.replace(/[^\w.-]+/g,'_')}`;
    const {error:uploadError}=await supabase.storage.from(bucket).upload(path,file,{contentType:file.type});
    if(uploadError)setError(uploadError.message);
    else if(!await add({title:names[kind],status:kind,file_path:path}))await supabase.storage.from(bucket).remove([path]);
    setBusy('');
  }

  async function unpin(record:AppRecord){
    if(await remove(record)&&record.payload.file_path)await supabase.storage.from(bucket).remove([record.payload.file_path]);
  }

  return <>
    <header className="section-heading"><h1 className="page-title">Vision Board</h1>
      <div className="upload-buttons">{(['vision','original'] as Kind[]).map(kind=><label key={kind} className="secondary-button file-button"><ImagePlus size={17}/> <span>{busy===kind?'Uploading…':kind==='vision'?'Upload vision board':'Upload my photo'}</span><input type="file" accept={allowed.join(',')} disabled={Boolean(busy)} onChange={event=>upload(kind,event)}/></label>)}</div>
    </header>
    {error&&<p className="error section-error">{error}</p>}
    {!slides.length?<section className="card empty-state"><h2>Upload your vision board</h2><p className="muted">Then add a photo of you today, and the two will fade into each other.</p></section>:<>
      <div className="stage" ref={stage}>
        {slides.map((record,position)=>sources[record.id]&&<img key={`${record.id}-${position}`} src={sources[record.id]} alt={record.payload.title||names[kindOf(record)]} className={position===current?'on':''}/>)}
        {!sources[shown.id]&&<div className="stage-wait">Loading picture…</div>}
        <span className="stage-label">{names[kindOf(shown)]}</span>
      </div>
      {slides.length>1&&<div className="stage-controls">
        <button className="secondary-button" onClick={()=>setPlaying(value=>!value)}>{playing?<><Pause size={16}/> Pause</>:<><Play size={16}/> Play</>}</button>
        <button className="secondary-button" onClick={()=>{setPlaying(false);setIndex(current+1)}}>Switch picture</button>
        <label className="inline-label">Change every<select className="plain-input" value={seconds} onChange={event=>setSeconds(Number(event.target.value))}>{[3,6,10,20,60].map(value=><option key={value} value={value}>{value} seconds</option>)}</select></label>
        <button className="secondary-button" onClick={()=>stage.current?.requestFullscreen()}><Maximize size={16}/> Full screen</button>
      </div>}
      {slides.length===1&&<p className="muted">Add {originals.length?'your vision board':'a photo of you today'} to see the fade between them.</p>}
    </>}
    {records.length>0&&<div className="thumbs">{[...records].sort((a,b)=>a.created_at.localeCompare(b.created_at)).map(record=><figure key={record.id}>
      {sources[record.id]?<button type="button" className="thumb" aria-label={`Show ${record.payload.title}`} onClick={()=>{setPlaying(false);setIndex(Math.max(0,slides.findIndex(item=>item.id===record.id)))}}><img src={sources[record.id]} alt=""/></button>:<div className="thumb">{record.payload.title}</div>}
      <figcaption>{record.payload.title||names[kindOf(record)]}<button className="icon-button delete-button" aria-label={`Remove ${record.payload.title||'picture'}`} onClick={()=>unpin(record)}><Trash2 size={14}/></button></figcaption>
    </figure>)}</div>}
  </>;
}
