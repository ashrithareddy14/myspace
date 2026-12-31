'use client';

import {useState,type FormEvent} from 'react';
import {ChevronLeft,ChevronRight,Trash2} from 'lucide-react';
import useRecords from './useRecords';
import {isoDate} from './TodoQuickAdd';
import type {AppRecord} from './SectionManager';

const key=(year:number,month:number,day:number)=>`${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;

export default function Calendar({initialRecords,loadError}:{initialRecords:AppRecord[];loadError:string}){
  const {records,error,add,update,remove}=useRecords('calendar',initialRecords,loadError);
  const [selected,setSelected]=useState(()=>isoDate());
  const [view,setView]=useState(()=>({year:new Date().getFullYear(),month:new Date().getMonth()}));
  const blanks=new Date(view.year,view.month,1).getDay();
  const length=new Date(view.year,view.month+1,0).getDate();
  const on=(date:string)=>records.filter(record=>record.payload.due_date===date).sort((a,b)=>(a.payload.due_time??'').localeCompare(b.payload.due_time??''));
  const undated=records.filter(record=>!record.payload.due_date);
  const move=(step:number)=>setView(current=>{const next=new Date(current.year,current.month+step,1);return {year:next.getFullYear(),month:next.getMonth()}});
  const goToday=()=>{const now=new Date();setView({year:now.getFullYear(),month:now.getMonth()});setSelected(isoDate())};

  async function create(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget,data=new FormData(form);
    const title=String(data.get('title')??'').trim();
    if(title&&await add({title,due_date:selected,due_time:String(data.get('time')??'')}))form.reset();
  }

  function row(record:AppRecord){
    return <li key={record.id}><span className="event-time">{record.payload.due_time||'All day'}</span><span className="event-title">{record.payload.title}{record.payload.details&&<small>{record.payload.details}</small>}</span><button className="icon-button delete-button" aria-label={`Delete ${record.payload.title}`} onClick={()=>remove(record)}><Trash2 size={15}/></button></li>;
  }

  return <>
    <header className="section-heading"><h1 className="page-title">Calendar</h1>
      <div className="month-nav"><button className="icon-button" aria-label="Previous month" onClick={()=>move(-1)}><ChevronLeft size={18}/></button><strong>{new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'}).format(new Date(view.year,view.month,1))}</strong><button className="icon-button" aria-label="Next month" onClick={()=>move(1)}><ChevronRight size={18}/></button><button className="secondary-button" onClick={goToday}>Today</button></div>
    </header>
    {error&&<p className="error section-error">{error}</p>}
    <div className="calendar-layout">
      <section className="card month">
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(day=><span className="weekday" key={day}>{day}</span>)}
        {Array.from({length:blanks},(_,index)=><span key={`blank${index}`}/>)}
        {Array.from({length},(_,index)=>{const date=key(view.year,view.month,index+1),events=on(date);return <button key={date} className={`day${date===selected?' selected':''}${date===isoDate()?' today':''}`} aria-label={`${date}, ${events.length} events`} aria-pressed={date===selected} onClick={()=>setSelected(date)}><span>{index+1}</span>{events.slice(0,2).map(record=><em key={record.id}>{record.payload.title}</em>)}{events.length>2&&<small>+{events.length-2} more</small>}</button>})}
      </section>
      <aside className="card agenda">
        <h2>{new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric'}).format(new Date(`${selected}T00:00:00`))}</h2>
        {on(selected).length?<ul className="events">{on(selected).map(row)}</ul>:<p className="muted">Nothing planned.</p>}
        <form className="sheet-form" onSubmit={create}>
          <input name="title" className="plain-input" placeholder="Event name" aria-label="Event name" required/>
          <input name="time" type="time" className="plain-input" aria-label="Time (optional)"/>
          <button className="primary">Add event</button>
        </form>
        {undated.length>0&&<><h3>Without a date</h3><ul className="events">{undated.map(record=><li key={record.id}><span className="event-title">{record.payload.title}</span><button className="secondary-button" onClick={()=>update(record,{...record.payload,due_date:selected})}>Put on this day</button></li>)}</ul></>}
      </aside>
    </div>
  </>;
}
