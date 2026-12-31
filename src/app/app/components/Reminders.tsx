'use client';

import {useState,type FormEvent} from 'react';
import {Trash2} from 'lucide-react';
import useRecords from './useRecords';
import {isoDate} from './TodoQuickAdd';
import type {AppRecord} from './SectionManager';

const groups=['Overdue','Today','Upcoming','Someday','Done'];

function groupOf({payload}:AppRecord){
  if(payload.done)return 'Done';
  if(!payload.due_date)return 'Someday';
  const today=isoDate(),now=new Date().toTimeString().slice(0,5);
  if(payload.due_date<today||(payload.due_date===today&&payload.due_time&&payload.due_time<now))return 'Overdue';
  return payload.due_date===today?'Today':'Upcoming';
}

export default function Reminders({initialRecords,loadError}:{initialRecords:AppRecord[];loadError:string}){
  const {records,error,add,update,remove}=useRecords('reminders',initialRecords,loadError);
  const [date,setDate]=useState(()=>isoDate());
  const when=(record:AppRecord)=>`${record.payload.due_date??'9999'} ${record.payload.due_time??''}`;

  async function create(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget,data=new FormData(form);
    const title=String(data.get('title')??'').trim();
    if(title&&await add({title,due_date:date,due_time:String(data.get('time')??'')}))form.reset();
  }

  return <>
    <header className="section-heading"><h1 className="page-title">Reminders</h1></header>
    {error&&<p className="error section-error">{error}</p>}
    <form className="card quick-bar" onSubmit={create}>
      <input name="title" className="plain-input grow" placeholder="Remind me to…" aria-label="Reminder" required/>
      <input type="date" className="plain-input" aria-label="Date" value={date} onChange={event=>setDate(event.target.value)}/>
      <input name="time" type="time" className="plain-input" aria-label="Time (optional)"/>
      <button className="primary">Remind me</button>
    </form>
    {!records.length&&<p className="muted">No reminders yet.</p>}
    <div className="reminders">{groups.map(group=>{const items=records.filter(record=>groupOf(record)===group).sort((a,b)=>when(a).localeCompare(when(b)));return items.length>0&&<section key={group} className={`reminder-group ${group.toLowerCase()}`}>
      <h2>{group} <span>{items.length}</span></h2>
      <ul className="card events">{items.map(record=><li key={record.id}>
        <input type="checkbox" aria-label={`Done: ${record.payload.title}`} checked={Boolean(record.payload.done)} onChange={()=>update(record,{...record.payload,done:!record.payload.done})}/>
        <span className="event-title">{record.payload.title}{record.payload.details&&<small>{record.payload.details}</small>}</span>
        <span className="event-time">{record.payload.due_date?new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(new Date(`${record.payload.due_date}T00:00:00`)):''} {record.payload.due_time}</span>
        <button className="icon-button delete-button" aria-label={`Delete ${record.payload.title}`} onClick={()=>remove(record)}><Trash2 size={15}/></button>
      </li>)}</ul>
    </section>})}</div>
  </>;
}
