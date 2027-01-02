'use client';

import {useState,type FormEvent} from 'react';
import {Check,ChevronLeft,ChevronRight,Flame,Pencil,Trash2} from 'lucide-react';
import Sheet from './Sheet';
import useRecords from './useRecords';
import {isoDate} from './TodoQuickAdd';
import type {AppRecord} from './SectionManager';

export type Schedule={type:'daily'|'alternate'|'weekdays'|'interval';days?:number[];every?:number;start:string};

const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const dayNumber=(date:string)=>Math.round(Date.parse(date)/86400000);
const fromNumber=(value:number)=>new Date(value*86400000).toISOString().slice(0,10);
const weekdayOf=(date:string)=>new Date(`${date}T00:00:00Z`).getUTCDay();
const label=(date:string)=>new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(`${date}T00:00:00Z`));

function isDue(schedule:Schedule,date:string){
  const passed=dayNumber(date)-dayNumber(schedule.start);
  if(passed<0)return false;
  if(schedule.type==='weekdays')return Boolean(schedule.days?.includes(weekdayOf(date)));
  if(schedule.type==='alternate')return passed%2===0;
  if(schedule.type==='interval')return passed%(schedule.every||1)===0;
  return true;
}

function describe(schedule:Schedule){
  if(schedule.type==='alternate')return 'Every other day';
  if(schedule.type==='interval')return `Every ${schedule.every} days`;
  if(schedule.type==='weekdays')return (schedule.days??[]).map(day=>weekdays[day]).join(', ');
  return 'Every day';
}

// Streaks count scheduled days only. Today does not break one until the day is over.
function statsFor(schedule:Schedule,done:Set<string>){
  const today=dayNumber(isoDate()),month:boolean[]=[];
  let streak=0,best=0;
  for(let value=dayNumber(schedule.start);value<=today;value++){
    const date=fromNumber(value);
    if(!isDue(schedule,date))continue;
    const ticked=done.has(date);
    if(!ticked&&value===today)continue;
    streak=ticked?streak+1:0;
    best=Math.max(best,streak);
    if(value>today-30)month.push(ticked);
  }
  return {streak,best,rate:month.length?Math.round(month.filter(Boolean).length/month.length*100):0};
}

function readSchedule(data:FormData):Schedule|null{
  const type=String(data.get('type')) as Schedule['type'];
  const start=String(data.get('start')||isoDate());
  if(type==='weekdays'){const days=data.getAll('day').map(Number);return days.length?{type,days,start}:null}
  if(type==='interval')return {type,every:Math.max(2,Number(data.get('every'))||3),start};
  return {type,start};
}

function ScheduleFields({initial}:{initial?:Schedule}){
  const [type,setType]=useState<Schedule['type']>(initial?.type??'daily');
  return <>
    <select name="type" className="plain-input" aria-label="How often" value={type} onChange={event=>setType(event.target.value as Schedule['type'])}>
      <option value="daily">Every day</option><option value="alternate">Every other day</option><option value="weekdays">Specific days of the week</option><option value="interval">Every few days</option>
    </select>
    {type==='weekdays'&&<span className="day-picks">{weekdays.map((name,index)=><label key={name}><input type="checkbox" name="day" value={index} defaultChecked={initial?.days?.includes(index)}/><span>{name}</span></label>)}</span>}
    {type==='interval'&&<label className="inline-label">Every<input type="number" name="every" min={2} max={90} defaultValue={initial?.every??3} className="plain-input number-input"/>days</label>}
    <label className="inline-label">Starting<input type="date" name="start" defaultValue={initial?.start??isoDate()} className="plain-input" required/></label>
  </>;
}

function MonthGrid({schedule,done,onToggle}:{schedule:Schedule;done:Set<string>;onToggle:(date:string)=>void}){
  const today=isoDate();
  const [month,setMonth]=useState(today.slice(0,7));
  const [year,number]=month.split('-').map(Number);
  const first=`${month}-01`;
  const length=new Date(Date.UTC(year,number,0)).getUTCDate();
  const days=Array.from({length},(_,index)=>fromNumber(dayNumber(first)+index));
  const title=new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(`${first}T00:00:00Z`));
  const shift=(by:number)=>setMonth(new Date(Date.UTC(year,number-1+by,1)).toISOString().slice(0,7));
  return <div className="habit-month">
    <div className="month-nav">
      <button type="button" className="icon-button" aria-label="Previous month" disabled={month<=schedule.start.slice(0,7)} onClick={()=>shift(-1)}><ChevronLeft size={16}/></button>
      <strong>{title}</strong>
      <button type="button" className="icon-button" aria-label="Next month" disabled={month>=today.slice(0,7)} onClick={()=>shift(1)}><ChevronRight size={16}/></button>
    </div>
    <div className="heat">
      {weekdays.map(name=><span key={name} className="weekday">{name}</span>)}
      {Array.from({length:weekdayOf(first)},(_,index)=><span key={`blank${index}`}/>)}
      {days.map(date=>{
        const state=done.has(date)?'done':date<schedule.start||!isDue(schedule,date)?'rest':date>today?'future':date===today?'due':'missed';
        const text=`${label(date)}: ${state==='done'?'done':state==='missed'?'missed':state==='due'?'due today':state==='future'?'upcoming':'not scheduled'}`;
        return <button type="button" key={date} className={`${state}${date===today?' now':''}`} title={text} aria-label={text} disabled={date>today||date<schedule.start} onClick={()=>onToggle(date)}>{Number(date.slice(8))}</button>;
      })}
    </div>
  </div>;
}

export default function Habits({initialRecords,loadError}:{initialRecords:AppRecord[];loadError:string}){
  const {records,error,setError,add,update,remove}=useRecords('habits',initialRecords,loadError);
  const [editing,setEditing]=useState<AppRecord|null>(null);
  const [formKey,setFormKey]=useState(0);
  const today=isoDate();
  const ordered=[...records].sort((a,b)=>a.created_at.localeCompare(b.created_at));
  const scheduleOf=(record:AppRecord):Schedule=>record.payload.schedule??{type:'daily',start:record.created_at.slice(0,10)};
  const dueToday=ordered.filter(record=>isDue(scheduleOf(record),today));
  const doneToday=dueToday.filter(record=>record.payload.history?.includes(today)).length;

  function toggle(record:AppRecord,date:string){
    const history=record.payload.history??[];
    void update(record,{...record.payload,history:history.includes(date)?history.filter(item=>item!==date):[...history,date]});
  }

  async function create(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const title=String(data.get('title')??'').trim(),schedule=readSchedule(data);
    if(!schedule){setError('Pick at least one day of the week.');return}
    if(title&&await add({title,schedule,history:[]}))setFormKey(value=>value+1);
  }

  function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const title=String(data.get('title')??'').trim(),schedule=readSchedule(data);
    if(!title||!schedule){setError('A habit needs a name and at least one day.');return}
    void update(editing!,{...editing!.payload,title,schedule});
    setEditing(null);
  }

  return <>
    <header className="section-heading"><h1 className="page-title">Habits</h1>{dueToday.length>0&&<span className="today-score">Today: {doneToday} of {dueToday.length} done</span>}</header>
    {error&&<p className="error section-error">{error}</p>}
    <form key={formKey} className="card quick-bar" onSubmit={create}>
      <input name="title" className="plain-input grow" placeholder="New habit, like Exercise 30 mins" aria-label="Habit name" required/>
      <ScheduleFields/>
      <button className="primary">Add habit</button>
    </form>
    {!records.length&&<p className="muted">No habits yet. Add one above.</p>}
    <div className="habits">{ordered.map(record=>{
      const schedule=scheduleOf(record),done=new Set(record.payload.history??[]),{streak,best,rate}=statsFor(schedule,done);
      const due=isDue(schedule,today),ticked=done.has(today);
      return <article className="card habit" key={record.id}>
        <div className="habit-info">
        <header>
          <div><h2>{record.payload.title}</h2><p className="muted">{describe(schedule)}</p></div>
          <div className="record-actions"><button className="icon-button" aria-label={`Edit ${record.payload.title}`} onClick={()=>setEditing(record)}><Pencil size={15}/></button><button className="icon-button delete-button" aria-label={`Delete ${record.payload.title}`} onClick={()=>remove(record)}><Trash2 size={15}/></button></div>
        </header>
        <button type="button" className={`tick${ticked?' ticked':''}`} aria-pressed={ticked} disabled={schedule.start>today} onClick={()=>toggle(record,today)}><Check size={17}/> {ticked?'Done today':schedule.start>today?`Starts ${label(schedule.start)}`:due?'Mark today done':'Rest day · tick anyway'}</button>
        <div className="habit-stats"><span><Flame size={15}/><strong>{streak}</strong> streak</span><span><strong>{best}</strong> best</span><span><strong>{rate}%</strong> last 30 days</span></div>
        </div>
        <div className="habit-side">
        <MonthGrid schedule={schedule} done={done} onToggle={date=>toggle(record,date)}/>
        <div className="legend"><span><i className="done"/>Done</span><span><i className="missed"/>Missed</span><span><i className="rest"/>Off day</span></div>
        </div>
      </article>;
    })}</div>
    {editing&&<Sheet title="Edit habit" onClose={()=>setEditing(null)}><form className="sheet-form" onSubmit={save}>
      <input name="title" className="plain-input" defaultValue={editing.payload.title} aria-label="Habit name" required/>
      <ScheduleFields initial={scheduleOf(editing)}/>
      <button className="primary">Save</button>
    </form></Sheet>}
  </>;
}
