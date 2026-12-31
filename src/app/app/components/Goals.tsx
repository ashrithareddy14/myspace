'use client';

import {useState,type FormEvent} from 'react';
import {Trash2,Trophy} from 'lucide-react';
import useRecords from './useRecords';
import {isoDate} from './TodoQuickAdd';
import type {AppRecord} from './SectionManager';

function countdown(date?:string){
  if(!date)return 'No target date';
  const days=Math.round((Date.parse(date)-Date.parse(isoDate()))/86400000);
  return days>1?`${days} days left`:days===1?'1 day left':days===0?'Due today':`${-days} days past target`;
}

function GoalCard({record,onChange,onDelete}:{record:AppRecord;onChange:(payload:AppRecord['payload'])=>void;onDelete:()=>void}){
  const [value,setValue]=useState(record.payload.progress??0);
  const [why,setWhy]=useState(record.payload.details??'');
  const complete=value===100;
  const commit=()=>{if(value!==(record.payload.progress??0))onChange({...record.payload,progress:value})};
  return <article className={`card goal${complete?' goal-complete':''}`}>
    <div className="ring" style={{background:`conic-gradient(${complete?'#1c9c6b':'var(--accent)'} ${value}%,var(--lavender) 0)`}}><span>{complete?<Trophy size={22}/>:`${value}%`}</span></div>
    <h2>{record.payload.title}</h2>
    <p className="muted">{complete?'Achieved':countdown(record.payload.due_date)}</p>
    <input type="range" min={0} max={100} step={5} value={value} aria-label={`Progress for ${record.payload.title}`} onChange={event=>setValue(Number(event.target.value))} onPointerUp={commit} onKeyUp={commit} onBlur={commit}/>
    <textarea className="plain-input" rows={2} value={why} onChange={event=>setWhy(event.target.value)} onBlur={()=>{if(why!==(record.payload.details??''))onChange({...record.payload,progress:value,details:why})}} placeholder="Why it matters, next step…" aria-label="Notes"/>
    <button className="icon-button delete-button" aria-label={`Delete ${record.payload.title}`} onClick={onDelete}><Trash2 size={15}/></button>
  </article>;
}

export default function Goals({initialRecords,loadError}:{initialRecords:AppRecord[];loadError:string}){
  const {records,error,add,update,remove}=useRecords('goals',initialRecords,loadError);
  const ordered=[...records].sort((a,b)=>a.created_at.localeCompare(b.created_at));

  async function create(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget,data=new FormData(form);
    const title=String(data.get('title')??'').trim();
    if(title&&await add({title,due_date:String(data.get('date')??''),progress:0}))form.reset();
  }

  return <>
    <header className="section-heading"><h1 className="page-title">Goals</h1></header>
    {error&&<p className="error section-error">{error}</p>}
    <form className="card quick-bar" onSubmit={create}>
      <input name="title" className="plain-input grow" placeholder="I want to…" aria-label="Goal" required/>
      <label className="inline-label">By<input name="date" type="date" className="plain-input"/></label>
      <button className="primary">Set goal</button>
    </form>
    {!records.length&&<p className="muted">No goals yet. Set one above.</p>}
    <div className="goals">{ordered.map(record=><GoalCard key={record.id} record={record} onChange={payload=>update(record,payload)} onDelete={()=>remove(record)}/>)}</div>
  </>;
}
