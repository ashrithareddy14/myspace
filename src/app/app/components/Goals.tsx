'use client';

import {useState,type FormEvent} from 'react';
import {Check,Trash2,Trophy,X} from 'lucide-react';
import Sheet from './Sheet';
import useRecords from './useRecords';
import {isoDate} from './TodoQuickAdd';
import {toTopics,type Topic} from './SkillCard';
import type {AppRecord} from './SectionManager';

const filters=['All','In progress','Not started','Achieved'] as const;
type Filter=typeof filters[number];

function stateOf(record:AppRecord):Filter{
  const progress=record.payload.progress??0;
  return progress===100?'Achieved':progress>0?'In progress':'Not started';
}

function countdown(date:string){
  const days=Math.round((Date.parse(date)-Date.parse(isoDate()))/86400000);
  return days>1?`${days} days left`:days===1?'1 day left':days===0?'Due today':`${-days} days past target`;
}

// Notes written before the checklist existed show up as its first points.
function stepsOf(record:AppRecord):Topic[]{
  return record.payload.topics??(record.payload.details??'').split('\n').map(line=>line.replace(/^\s*(->|→|[-*•])\s*/,'').trim()).filter(Boolean).map((name,index)=>({id:`note-${index}`,name,done:false}));
}

// With a checklist, progress is the share of points ticked.
function withSteps(payload:AppRecord['payload'],topics:Topic[]):AppRecord['payload']{
  const progress=topics.length?Math.round(topics.filter(topic=>topic.done).length/topics.length*100):0;
  return {...payload,topics,progress,details:''};
}

function Steps({record,onChange}:{record:AppRecord;onChange:(topics:Topic[])=>void}){
  const [name,setName]=useState('');
  const steps=stepsOf(record);
  function add(event:FormEvent){
    event.preventDefault();
    const added=toTopics([name.replace(/^\s*(->|→)/,'')]);
    if(!added.length)return;
    onChange([...steps,...added]);
    setName('');
  }
  return <section className="goal-steps">
    <h3>Points to do{steps.length>0&&<span>{steps.filter(step=>step.done).length} of {steps.length}</span>}</h3>
    <ul className="topics">{steps.map(step=><li key={step.id} className={step.done?'done':''}>
      <label><input type="checkbox" checked={step.done} onChange={()=>onChange(steps.map(item=>item.id===step.id?{...item,done:!item.done}:item))}/><span>{step.name}</span></label>
      <button type="button" className="icon-button" aria-label={`Remove ${step.name}`} onClick={()=>onChange(steps.filter(item=>item.id!==step.id))}><X size={14}/></button>
    </li>)}</ul>
    <form className="topic-add" onSubmit={add}><input aria-label="New point" value={name} onChange={event=>setName(event.target.value)} placeholder="Add a point, press Enter"/><button className="secondary-button" disabled={!name.trim()}>Add</button></form>
  </section>;
}

function GoalCard({record,onChange,onOpen}:{record:AppRecord;onChange:(payload:AppRecord['payload'])=>void;onOpen:()=>void}){
  const {title,due_date:date}=record.payload;
  const steps=stepsOf(record),listed=steps.length>0;
  const [value,setValue]=useState(record.payload.progress??0);
  const complete=value===100;
  const commit=()=>{if(value!==(record.payload.progress??0))onChange({...record.payload,progress:value})};
  const note=complete?'Achieved':[listed&&`${steps.filter(step=>step.done).length} of ${steps.length} done`,date&&countdown(date)].filter(Boolean).join(' · ');
  return <article className={`card goal${complete?' goal-complete':''}`}>
    <div className="ring" style={{background:`conic-gradient(${complete?'#1c9c6b':'var(--accent)'} ${value}%,var(--lavender) 0)`}}><span>{complete?<Trophy size={18}/>:`${value}%`}</span></div>
    <button type="button" className="goal-open" onClick={onOpen} title="Open goal"><strong>{title}</strong><small>{note||'Add points or date'}</small></button>
    {!listed&&<button type="button" className="goal-check" aria-pressed={complete} aria-label={complete?`Mark ${title} not achieved`:`Mark ${title} achieved`} title={complete?'Undo':'Mark achieved'} onClick={()=>onChange({...record.payload,progress:complete?0:100})}><Check size={15}/></button>}
    {listed?<div className="progress goal-bar"><span style={{width:`${value}%`}}/></div>:<input type="range" min={0} max={100} step={5} value={value} aria-label={`Progress for ${title}`} onChange={event=>setValue(Number(event.target.value))} onPointerUp={commit} onKeyUp={commit} onBlur={commit}/>}
  </article>;
}

export default function Goals({initialRecords,loadError}:{initialRecords:AppRecord[];loadError:string}){
  const {records,error,add,update,remove}=useRecords('goals',initialRecords,loadError);
  const [filter,setFilter]=useState<Filter>('All');
  const [openId,setOpenId]=useState('');
  const ordered=[...records].sort((a,b)=>a.created_at.localeCompare(b.created_at));
  const shown=ordered.filter(record=>filter==='All'||stateOf(record)===filter);
  const open=records.find(record=>record.id===openId);
  const count=(name:Filter)=>name==='All'?records.length:records.filter(record=>stateOf(record)===name).length;

  async function create(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget,data=new FormData(form);
    const title=String(data.get('title')??'').trim();
    if(title&&await add({title,due_date:String(data.get('date')??''),progress:0})){form.reset();setFilter('All')}
  }

  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const title=String(data.get('title')??'').trim();
    if(!title||!open)return;
    void update(open,{...open.payload,title,due_date:String(data.get('date')??''),progress:data.has('progress')?Number(data.get('progress')):open.payload.progress});
    setOpenId('');
  }

  return <>
    <header className="section-heading"><h1 className="page-title">Goals</h1>{records.length>0&&<span className="today-score">{count('Achieved')} of {records.length} achieved</span>}</header>
    {error&&<p className="error section-error">{error}</p>}
    <form className="card quick-bar" onSubmit={create}>
      <input name="title" className="plain-input grow" placeholder="I want to…" aria-label="Goal" required/>
      <label className="inline-label">By<input name="date" type="date" className="plain-input"/></label>
      <button className="primary">Set goal</button>
    </form>
    {records.length>0&&<div className="goal-filters" role="group" aria-label="Show goals">{filters.map(name=><button key={name} type="button" aria-pressed={filter===name} onClick={()=>setFilter(name)}>{name}<span>{count(name)}</span></button>)}</div>}
    {!records.length?<p className="muted">No goals yet. Set one above.</p>:!shown.length&&<p className="muted">No goals here.</p>}
    <div className="goals">{shown.map(record=><GoalCard key={`${record.id}-${record.payload.progress??0}`} record={record} onChange={payload=>update(record,payload)} onOpen={()=>setOpenId(record.id)}/>)}</div>
    {open&&<Sheet title="Goal" onClose={()=>setOpenId('')}>
      <Steps record={open} onChange={topics=>update(open,withSteps(open.payload,topics))}/>
      <form className="sheet-form" onSubmit={save}>
      <label>Goal<input name="title" className="plain-input" defaultValue={open.payload.title} required/></label>
      <label>Target date<input name="date" type="date" className="plain-input" defaultValue={open.payload.due_date}/></label>
      {!stepsOf(open).length&&<label>Progress<select name="progress" className="plain-input" defaultValue={open.payload.progress??0}>{Array.from({length:21},(_,index)=>index*5).map(value=><option key={value} value={value}>{value}%</option>)}</select></label>}
      <button className="primary">Save</button>
      <button type="button" className="secondary-button goal-delete" onClick={async()=>{if(await remove(open))setOpenId('')}}><Trash2 size={15}/> Delete goal</button>
    </form></Sheet>}
  </>;
}
