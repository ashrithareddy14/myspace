'use client';

import {useState,type FormEvent,type ReactNode} from 'react';
import {X} from 'lucide-react';
import type {AppRecord} from './SectionManager';

export type Topic={id:string;name:string;done:boolean};
type Props={record:AppRecord;actions:ReactNode;onChange:(topics:Topic[])=>void};

export function toTopics(lines:string[]):Topic[]{
  return lines.map(line=>line.replace(/^\s*[-*•]\s+/,'').trim()).filter(Boolean).map(name=>({id:crypto.randomUUID?.()??`${Date.now()}-${Math.random()}`,name,done:false}));
}

export default function SkillCard({record,actions,onChange}:Props){
  const [name,setName]=useState('');
  const topics=record.payload.topics??[];
  const done=topics.filter(topic=>topic.done).length;
  const percent=topics.length?Math.round(done/topics.length*100):0;

  function add(event:FormEvent){
    event.preventDefault();
    const added=toTopics([name]);
    if(!added.length)return;
    onChange([...topics,...added]);
    setName('');
  }

  return <article className={`card skill${topics.length&&percent===100?' skill-complete':''}`}>
    <header><h2>{record.payload.title||'Untitled skill'}</h2>{actions}</header>
    {record.payload.details&&<p className="muted record-details">{record.payload.details}</p>}
    <div className="skill-numbers"><span>{topics.length?`${done} of ${topics.length} topics`:'No topics yet'}</span><strong>{percent}%</strong></div>
    <div className="progress" role="progressbar" aria-label={`${record.payload.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{width:`${percent}%`}}/></div>
    <ul className="topics">{topics.map(topic=><li key={topic.id} className={topic.done?'done':''}>
      <label><input type="checkbox" checked={topic.done} onChange={()=>onChange(topics.map(item=>item.id===topic.id?{...item,done:!item.done}:item))}/><span>{topic.name}</span></label>
      <button type="button" className="icon-button" aria-label={`Remove ${topic.name}`} onClick={()=>{if(window.confirm(`Remove “${topic.name}”?`))onChange(topics.filter(item=>item.id!==topic.id))}}><X size={14}/></button>
    </li>)}</ul>
    <form className="topic-add" onSubmit={add}><input aria-label="New sub-topic" value={name} onChange={event=>setName(event.target.value)} placeholder="Add sub-topic, press Enter"/><button className="secondary-button" disabled={!name.trim()}>Add</button></form>
  </article>;
}
