'use client';

import {useState,type FormEvent,type KeyboardEvent} from 'react';

type Props={defaultDate:string;onAdd:(titles:string[],dueDate:string)=>Promise<boolean>};
type Choice='today'|'tomorrow'|'pick'|'none';

export function isoDate(daysAhead=0){
  const day=new Date();
  day.setDate(day.getDate()+daysAhead);
  return `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`;
}

export default function TodoQuickAdd({defaultDate,onAdd}:Props){
  const [choice,setChoice]=useState<Choice>('today');
  const [picked,setPicked]=useState('');
  const [text,setText]=useState('');
  const [busy,setBusy]=useState(false);

  // A date chosen in "Show date" takes over until another day is clicked here.
  const [followed,setFollowed]=useState('');
  if(defaultDate!==followed){
    setFollowed(defaultDate);
    if(defaultDate){setChoice('pick');setPicked(defaultDate)}
  }

  const titles=text.split('\n').map(line=>line.replace(/^\s*[-*•]\s+/,'').trim()).filter(Boolean);
  const dueDate=choice==='today'?isoDate():choice==='tomorrow'?isoDate(1):choice==='pick'?picked:'';
  const ready=titles.length>0&&!busy&&(choice!=='pick'||Boolean(picked));

  async function submit(event?:FormEvent){
    event?.preventDefault();
    if(!ready)return;
    setBusy(true);
    if(await onAdd(titles,dueDate))setText('');
    setBusy(false);
  }

  function onKeyDown(event:KeyboardEvent<HTMLTextAreaElement>){
    if(event.key==='Enter'&&(event.ctrlKey||event.metaKey))void submit();
  }

  const chips:[Choice,string][]=[['today','Today'],['tomorrow','Tomorrow'],['pick','Pick a day'],['none','No date']];

  return <form className="card quick-add" onSubmit={submit}>
    <div className="quick-add-days" role="group" aria-label="When">
      {chips.map(([value,label])=><button type="button" key={value} className={choice===value?'active':''} aria-pressed={choice===value} onClick={()=>setChoice(value)}>{label}</button>)}
      {choice==='pick'&&<input type="date" aria-label="Task date" value={picked} onChange={event=>setPicked(event.target.value)}/>}
    </div>
    <textarea aria-label="Tasks, one per line" rows={Math.max(3,text.split('\n').length)} value={text} onChange={event=>setText(event.target.value)} onKeyDown={onKeyDown} placeholder={'Type your tasks, one per line\nRevise SQL joins\nApply to two companies'}/>
    <div className="quick-add-footer">
      <span className="muted">Enter for next task · Ctrl+Enter to add all</span>
      <button className="primary" disabled={!ready}>{busy?'Adding…':titles.length>1?`Add ${titles.length} tasks`:'Add task'}</button>
    </div>
  </form>;
}
