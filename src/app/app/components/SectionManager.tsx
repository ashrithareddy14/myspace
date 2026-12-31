'use client';

import {useEffect,useMemo,useRef,useState,type FormEvent} from 'react';
import {createBrowserClient} from '@supabase/ssr';
import {useRouter} from 'next/navigation';
import TodoQuickAdd,{isoDate} from './TodoQuickAdd';
import Certificate,{bucket} from './Certificate';
import type {Schedule} from './Habits';
import SkillCard,{toTopics,type Topic} from './SkillCard';
import {Pencil,Plus,Search,Trash2,X} from 'lucide-react';

export type AppRecord={id:string;record_type:string;payload:{title?:string;details?:string;due_date?:string;done?:boolean;link?:string;file_path?:string;file_name?:string;topics?:Topic[];role?:string;status?:string;due_time?:string;pinned?:boolean;color?:string;progress?:number;schedule?:Schedule;history?:string[]};created_at:string;updated_at:string};
type Props={section:string;title:string;initialRecords:AppRecord[];loadError:string};

export default function SectionManager({section,title,initialRecords,loadError}:Props){
  const supabase=useMemo(()=>createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!),[]);
  const router=useRouter();
  const [records,setRecords]=useState(initialRecords);
  const [search,setSearch]=useState('');
  const [editing,setEditing]=useState<AppRecord|null>(null);
  const [formOpen,setFormOpen]=useState(false);
  const [titleValue,setTitleValue]=useState('');
  const [detailsValue,setDetailsValue]=useState('');
  const [dateValue,setDateValue]=useState('');
  const [selectedDate,setSelectedDate]=useState('');
  const [dated,setDated]=useState(true);
  const [error,setError]=useState(loadError);
  const [busy,setBusy]=useState(false);
  const isTodo=section==='todo';
  const isCert=section==='certifications';
  const isPrep=section==='prep';
  const [newTopics,setNewTopics]=useState('');
  const writes=useRef<Promise<unknown>>(Promise.resolve());
  const filtered=records.filter(record=>`${record.payload?.title??''} ${record.payload?.details??''} ${record.payload?.topics?.map(topic=>topic.name).join(' ')??''}`.toLowerCase().includes(search.toLowerCase())&&(!isTodo||!selectedDate||record.payload?.due_date===selectedDate));
  const ordered=[...filtered].sort((a,b)=>{if(isTodo){const byDate=(a.payload?.due_date||'9999-99-99').localeCompare(b.payload?.due_date||'9999-99-99');if(byDate)return byDate;if(a.payload?.due_date)return a.created_at.localeCompare(b.created_at)}return isPrep?a.created_at.localeCompare(b.created_at):b.updated_at.localeCompare(a.updated_at)});
  const grouped=isTodo?ordered.reduce<Record<string,AppRecord[]>>((groups,record)=>{const key=record.payload?.due_date||'No date';(groups[key]??=[]).push(record);return groups},{}):{'':ordered};
  function today(){const now=new Date();return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`}
  function dateLabel(value:string){if(value==='No date')return value;return new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date(`${value}T00:00:00`))}

  // The edit form sits at the top, so bring it into view when editing from far down.
  const formRef=useRef<HTMLFormElement>(null);
  useEffect(()=>{if(formOpen)formRef.current?.scrollIntoView({behavior:'smooth',block:'center'})},[formOpen,editing]);

  async function addTasks(titles:string[],dueDate:string){
    setError('');
    const start=Date.now();
    // Distinct timestamps keep the typed order after a reload.
    const rows=titles.map((title,index)=>{const time=new Date(start+index).toISOString();return {record_type:section,payload:{title,details:'',...(dueDate?{due_date:dueDate,done:false}:{})},created_at:time,updated_at:time}});
    const {data,error:writeError}=await supabase.from('app_records').insert(rows).select('id,record_type,payload,created_at,updated_at');
    if(writeError){setError(writeError.message);return false}
    setRecords(current=>[...(data as AppRecord[]),...current]);
    setSearch('');
    if(selectedDate&&selectedDate!==dueDate)setSelectedDate(dueDate);
    router.refresh();
    return true;
  }
  function noteTitle(date:string){if(date===isoDate())return 'Today';if(date===isoDate(1))return 'Tomorrow';return new Intl.DateTimeFormat(undefined,{weekday:'long'}).format(new Date(`${date}T00:00:00`))}
  function noteDate(date:string){return new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:date.startsWith(isoDate().slice(0,4))?undefined:'numeric'}).format(new Date(`${date}T00:00:00`))}
  // Colour follows the date, so a day keeps its colour when other notes are added.
  function noteColor(date:string){return `sticky-${Math.floor(Date.parse(date)/86400000)%4}`}

  function startNew(){setNewTopics('');setEditing(null);setTitleValue('');setDetailsValue('');setDated(true);setDateValue(isTodo?selectedDate||today():'');setError('');setFormOpen(true)}
  function startEdit(record:AppRecord){setEditing(record);setTitleValue(record.payload?.title??'');setDetailsValue(record.payload?.details??'');setDated(Boolean(record.payload?.due_date));setDateValue(record.payload?.due_date||today());setError('');setFormOpen(true)}
  async function save(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setError('');const payload={...(isCert||isPrep?editing?.payload:{}),...(isPrep&&!editing?{topics:toTopics(newTopics.split('\n'))}:{}),title:titleValue.trim(),details:detailsValue.trim(),...(isTodo&&dated?{due_date:dateValue,done:editing?.payload?.done??false}:{})};if(editing){const {data,error:writeError}=await supabase.from('app_records').update({payload}).eq('id',editing.id).eq('record_type',section).select('id,record_type,payload,created_at,updated_at').single();if(writeError)setError(writeError.message);else{setRecords(current=>current.map(record=>record.id===editing.id?data as AppRecord:record));setFormOpen(false);router.refresh()}}else{const {data,error:writeError}=await supabase.from('app_records').insert({record_type:section,payload}).select('id,record_type,payload,created_at,updated_at').single();if(writeError)setError(writeError.message);else{setRecords(current=>[data as AppRecord,...current]);setFormOpen(false);router.refresh()}}setBusy(false)}
  async function remove(record:AppRecord){if(!window.confirm(`Delete “${record.payload?.title||'this item'}”?`))return;setError('');setRecords(current=>current.filter(item=>item.id!==record.id));const {error:writeError}=await supabase.from('app_records').delete().eq('id',record.id).eq('record_type',section);if(writeError){setError(writeError.message);setRecords(current=>[...current,record])}else{if(record.payload?.file_path)await supabase.storage.from(bucket).remove([record.payload.file_path]);router.refresh()}}

  async function toggle(record:AppRecord){setError('');const done=!record.payload?.done;const payload={...record.payload,done};const mark=(value:AppRecord['payload'])=>setRecords(current=>current.map(item=>item.id===record.id?{...item,payload:value}:item));mark(payload);const {error:writeError}=await supabase.from('app_records').update({payload}).eq('id',record.id).eq('record_type',section);if(writeError){setError(writeError.message);mark(record.payload)}else router.refresh()}

  async function savePayload(record:AppRecord,payload:AppRecord['payload']){
    setError('');
    const {data,error:writeError}=await supabase.from('app_records').update({payload}).eq('id',record.id).eq('record_type',section).select('id,record_type,payload,created_at,updated_at').single();
    if(writeError){setError(writeError.message);return false}
    setRecords(current=>current.map(item=>item.id===record.id?data as AppRecord:item));
    router.refresh();
    return true;
  }

  // Shown at once; writes run one after another so quick ticks cannot overwrite each other.
  function changeTopics(record:AppRecord,topics:Topic[]){
    setError('');
    const payload={...record.payload,topics};
    setRecords(current=>current.map(item=>item.id===record.id?{...item,payload}:item));
    writes.current=writes.current.then(async()=>{
      const {error:writeError}=await supabase.from('app_records').update({payload}).eq('id',record.id).eq('record_type',section);
      if(writeError)setError(`Not saved: ${writeError.message}. Refresh the page and try again.`);else router.refresh();
    });
  }

  function actions(record:AppRecord){return <div className="record-actions"><button className="icon-button" aria-label={`Edit ${record.payload?.title||'item'}`} onClick={()=>{setOpenDate('');startEdit(record)}}><Pencil size={16}/></button><button className="icon-button delete-button" aria-label={`Delete ${record.payload?.title||'item'}`} onClick={()=>remove(record)}><Trash2 size={16}/></button></div>}

  // On the card only the box ticks, so a click on the text opens the note. Inside the note the whole line ticks.
  function checklist(items:AppRecord[],opened:boolean){
    const Row=opened?'label':'div';
    return <ul className="checklist">{items.map(record=><li className={record.payload?.done?'done':''} key={record.id}><Row className="check-row"><input type="checkbox" aria-label={record.payload?.title||'Untitled item'} checked={Boolean(record.payload?.done)} onChange={()=>toggle(record)}/><span className="record-copy"><span className="check-title">{record.payload?.title||'Untitled item'}</span>{record.payload?.details&&<span className="muted record-details">{record.payload.details}</span>}</span></Row>{actions(record)}</li>)}</ul>;
  }

  const [openDate,setOpenDate]=useState('');
  const openItems=openDate?records.filter(record=>record.payload?.due_date===openDate).sort((a,b)=>a.created_at.localeCompare(b.created_at)):[];
  useEffect(()=>{if(openDate&&openItems.length===0)setOpenDate('')},[openDate,openItems.length]);
  async function addToNote(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget;
    const title=String(new FormData(form).get('task')??'').trim();
    if(title&&await addTasks([title],openDate))form.reset();
  }

  const [moving,setMoving]=useState(false);
  async function moveNote(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const target=String(new FormData(event.currentTarget).get('date')??'');
    if(!target||target===openDate)return;
    setMoving(true);setError('');
    const results=await Promise.all(openItems.map(record=>supabase.from('app_records').update({payload:{...record.payload,due_date:target}}).eq('id',record.id).eq('record_type',section).select('id,record_type,payload,created_at,updated_at').single()));
    const moved=new Map(results.flatMap(result=>result.data?[[(result.data as AppRecord).id,result.data as AppRecord] as const]:[]));
    setRecords(current=>current.map(record=>moved.get(record.id)??record));
    const failed=results.find(result=>result.error)?.error;
    if(failed)setError(failed.message);
    else{setOpenDate(target);if(selectedDate)setSelectedDate(target)}
    setMoving(false);
    router.refresh();
  }

  return <><header className="section-heading"><h1 className="page-title">{title}</h1><div className="section-toolbar"><label className="search-box"><Search size={17}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder={`Search ${title.toLowerCase()}`}/></label>{isTodo&&<label className="date-filter">Show date<input type="date" value={selectedDate} onChange={event=>setSelectedDate(event.target.value)}/>{selectedDate&&<button type="button" className="clear-date" onClick={()=>setSelectedDate('')}>All dates</button>}</label>}<span className="muted item-count">{filtered.length} {isPrep?(filtered.length===1?'skill':'skills'):isTodo?(filtered.length===1?'task':'tasks'):filtered.length===1?'certification':'certifications'}</span></div>{!isTodo&&<button className="primary add-button" onClick={startNew}><Plus size={17}/> {isPrep?'Add skill':isCert?'Add certification':'Add item'}</button>}</header>
    {isTodo&&<TodoQuickAdd defaultDate={selectedDate} onAdd={addTasks}/>}
    {error&&<p className="error section-error">{error}</p>}
    {formOpen&&<form ref={formRef} className="card item-form" onSubmit={save}><div className="form-heading"><h2>{isPrep?(editing?'Edit skill':'New skill'):isCert?(editing?'Edit certification':'New certification'):editing?'Edit task':'New task'}</h2><button className="icon-button" type="button" aria-label="Close form" onClick={()=>setFormOpen(false)}><X size={18}/></button></div><label className="field">{isPrep?'Skill name':isCert?'Certification name':'Task'}<input autoFocus required maxLength={160} value={titleValue} onChange={event=>setTitleValue(event.target.value)}/></label>{isTodo&&<><div className="task-type" role="group" aria-label="Task type"><button type="button" className={dated?'active':''} aria-pressed={dated} onClick={()=>setDated(true)}>For a day</button><button type="button" className={dated?'':'active'} aria-pressed={!dated} onClick={()=>setDated(false)}>No date</button></div>{dated&&<label className="field">Task date<input type="date" required value={dateValue} onChange={event=>setDateValue(event.target.value)}/></label>}</>}{isPrep&&!editing&&<label className="field">Sub-topics, one per line<textarea rows={5} value={newTopics} onChange={event=>setNewTopics(event.target.value)}/></label>}<label className="field">Details<textarea rows={4} value={detailsValue} onChange={event=>setDetailsValue(event.target.value)} placeholder="Add details, links, or notes"/></label><div className="form-actions"><button className="primary" disabled={busy||!titleValue.trim()||(isTodo&&dated&&!dateValue)}>{busy?'Saving…':'Save'}</button><button className="secondary-button" type="button" onClick={()=>setFormOpen(false)}>Cancel</button></div></form>}
    {filtered.length===0?<section className="card empty-state"><div className="empty-icon"><Plus size={20}/></div><h2>{search||selectedDate?'No matching items':'Nothing here yet'}</h2><p className="muted">{search||selectedDate?'Try another search or choose a different date.':isTodo?'Type your tasks in the box above.':isPrep?'Add a skill you are preparing.':'Add a course or certificate you are working on.'}</p>{!isTodo&&!search&&!selectedDate&&<button className="secondary-button" onClick={startNew}>{isPrep?'Add the first skill':'Add the first certification'}</button>}</section>:isPrep?<div className="skills">{ordered.map(record=><SkillCard key={record.id} record={record} actions={actions(record)} onChange={topics=>changeTopics(record,topics)}/>)}</div>:<div className={isTodo?'todo-groups sticky-board':'todo-groups'}>{Object.entries(grouped).map(([date,items])=><section className={!isTodo?'todo-group':date==='No date'?'todo-group undated':`sticky ${noteColor(date)}`} key={date} onClick={event=>{if(isTodo&&date!=='No date'&&!(event.target as HTMLElement).closest('input,.record-actions'))setOpenDate(date)}}><header className="todo-group-heading"><h2 title={isTodo&&date!=='No date'?dateLabel(date):undefined}>{!isTodo?title:date==='No date'?date:<button type="button" className="note-open">{noteTitle(date)}</button>}</h2><span>{isTodo&&date!=='No date'?`${items.filter(item=>item.payload?.done).length}/${items.length}`:items.length}</span></header>{isTodo&&date!=='No date'?checklist(items,false):<div className="record-list">{items.map(record=><article className={`card record-card${isCert&&record.payload?.done?' cert-complete':''}`} key={record.id}><div className="record-copy"><h2>{record.payload?.title||'Untitled item'}</h2>{record.payload?.details&&<p className="muted record-details">{record.payload.details}</p>}{isCert&&<Certificate record={record} supabase={supabase} onToggle={()=>toggle(record)} onSave={payload=>savePayload(record,payload)}/>}{isTodo&&record.payload?.due_date&&<span className="task-date-tag">{dateLabel(record.payload.due_date)}</span>}<time className="record-date" dateTime={record.updated_at}>Updated {new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(new Date(record.updated_at))}</time></div>{actions(record)}</article>)}</div>}{isTodo&&date!=='No date'&&<time className="sticky-date" dateTime={date}>{noteDate(date)}</time>}</section>)}</div>}
    {openItems.length>0&&<dialog ref={element=>{if(element&&!element.open)element.showModal()}} className={`note-dialog ${noteColor(openDate)}`} aria-label={dateLabel(openDate)} onClose={()=>setOpenDate('')} onClick={event=>{if(event.target===event.currentTarget)event.currentTarget.close()}}><div className="note-body">
      <header><div><h2>{noteTitle(openDate)}</h2><p>{dateLabel(openDate)} · {openItems.filter(item=>item.payload?.done).length}/{openItems.length} done</p></div><button type="button" className="icon-button" aria-label="Close note" onClick={()=>setOpenDate('')}><X size={20}/></button></header>
      <form className="note-move" key={openDate} onSubmit={moveNote}><label>Date<input type="date" name="date" required defaultValue={openDate}/></label><button className="secondary-button" disabled={moving}>{moving?'Moving…':'Change date'}</button></form>
      {error&&<p className="error">{error}</p>}
      {checklist(openItems,true)}
      <form className="note-add" onSubmit={addToNote}><input name="task" aria-label="New task" placeholder="Add a task and press Enter" autoComplete="off"/><button className="secondary-button">Add</button></form>
    </div></dialog>}
  </>;
}
