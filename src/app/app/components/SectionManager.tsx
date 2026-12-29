'use client';

import {useMemo,useState,type FormEvent} from 'react';
import {createBrowserClient} from '@supabase/ssr';
import {Pencil,Plus,Search,Trash2,X} from 'lucide-react';

export type AppRecord={id:string;record_type:string;payload:{title?:string;details?:string;due_date?:string};created_at:string;updated_at:string};
type Props={section:string;title:string;description:string;initialRecords:AppRecord[];loadError:string};

export default function SectionManager({section,title,description,initialRecords,loadError}:Props){
  const supabase=useMemo(()=>createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!),[]);
  const [records,setRecords]=useState(initialRecords);
  const [search,setSearch]=useState('');
  const [editing,setEditing]=useState<AppRecord|null>(null);
  const [formOpen,setFormOpen]=useState(false);
  const [titleValue,setTitleValue]=useState('');
  const [detailsValue,setDetailsValue]=useState('');
  const [dateValue,setDateValue]=useState('');
  const [selectedDate,setSelectedDate]=useState('');
  const [error,setError]=useState(loadError);
  const [busy,setBusy]=useState(false);
  const isTodo=section==='todo';
  const filtered=records.filter(record=>`${record.payload?.title??''} ${record.payload?.details??''}`.toLowerCase().includes(search.toLowerCase())&&(!isTodo||!selectedDate||record.payload?.due_date===selectedDate));
  const ordered=[...filtered].sort((a,b)=>{if(isTodo){const byDate=(a.payload?.due_date??'').localeCompare(b.payload?.due_date??'');if(byDate)return byDate}return b.updated_at.localeCompare(a.updated_at)});
  const grouped=isTodo?ordered.reduce<Record<string,AppRecord[]>>((groups,record)=>{const key=record.payload?.due_date||'No date';(groups[key]??=[]).push(record);return groups},{}):{'':ordered};
  function today(){const now=new Date();return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`}
  function dateLabel(value:string){if(value==='No date')return value;return new Intl.DateTimeFormat(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(new Date(`${value}T00:00:00`))}

  function startNew(){setEditing(null);setTitleValue('');setDetailsValue('');setDateValue(isTodo?today():'');setError('');setFormOpen(true)}
  function startEdit(record:AppRecord){setEditing(record);setTitleValue(record.payload?.title??'');setDetailsValue(record.payload?.details??'');setDateValue(record.payload?.due_date??'');setError('');setFormOpen(true)}
  async function save(event:FormEvent<HTMLFormElement>){event.preventDefault();setBusy(true);setError('');const {data:{user},error:authError}=await supabase.auth.getUser();if(authError||!user){setError('Please sign in again.');setBusy(false);return}const payload={title:titleValue.trim(),details:detailsValue.trim(),...(isTodo?{due_date:dateValue}:{})};if(editing){const {data,error:writeError}=await supabase.from('app_records').update({payload}).eq('id',editing.id).eq('record_type',section).select('id,record_type,payload,created_at,updated_at').single();if(writeError)setError(writeError.message);else{setRecords(current=>current.map(record=>record.id===editing.id?data as AppRecord:record));setFormOpen(false)}}else{const {data,error:writeError}=await supabase.from('app_records').insert({owner_id:user.id,record_type:section,payload}).select('id,record_type,payload,created_at,updated_at').single();if(writeError)setError(writeError.message);else{setRecords(current=>[data as AppRecord,...current]);setFormOpen(false)}}setBusy(false)}
  async function remove(record:AppRecord){if(!window.confirm(`Delete “${record.payload?.title||'this item'}”?`))return;setError('');const {error:writeError}=await supabase.from('app_records').delete().eq('id',record.id).eq('record_type',section);if(writeError)setError(writeError.message);else setRecords(current=>current.filter(item=>item.id!==record.id))}

  return <><header className="section-heading"><div><p className="eyebrow">MYSPACE</p><h1 className="page-title">{title}</h1><p className="muted section-description">{description}</p></div><button className="primary add-button" onClick={startNew}><Plus size={17}/> Add item</button></header>
    <div className="section-toolbar"><label className="search-box"><Search size={17}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder={`Search ${title.toLowerCase()}`}/></label>{isTodo&&<label className="date-filter">Show date<input type="date" value={selectedDate} onChange={event=>setSelectedDate(event.target.value)}/>{selectedDate&&<button type="button" className="clear-date" onClick={()=>setSelectedDate('')}>All dates</button>}</label>}<span className="muted item-count">{filtered.length} {filtered.length===1?'item':'items'}</span></div>
    {error&&<p className="error section-error">{error}</p>}
    {formOpen&&<form className="card item-form" onSubmit={save}><div className="form-heading"><h2>{editing?'Edit item':`New ${title.toLowerCase()} item`}</h2><button className="icon-button" type="button" aria-label="Close form" onClick={()=>setFormOpen(false)}><X size={18}/></button></div><label className="field">Title<input autoFocus required maxLength={160} value={titleValue} onChange={event=>setTitleValue(event.target.value)}/></label>{isTodo&&<label className="field">Task date<input type="date" required value={dateValue} onChange={event=>setDateValue(event.target.value)}/></label>}<label className="field">Details<textarea rows={4} value={detailsValue} onChange={event=>setDetailsValue(event.target.value)} placeholder="Add details, links, or notes"/></label><div className="form-actions"><button className="primary" disabled={busy||!titleValue.trim()||(isTodo&&!dateValue)}>{busy?'Saving…':'Save item'}</button><button className="secondary-button" type="button" onClick={()=>setFormOpen(false)}>Cancel</button></div></form>}
    {filtered.length===0?<section className="card empty-state"><div className="empty-icon"><Plus size={20}/></div><h2>{search||selectedDate?'No matching items':'Nothing here yet'}</h2><p className="muted">{search||selectedDate?'Try another search or choose a different date.':'Add an item to get started. Your changes save to your private Supabase account.'}</p>{!search&&!selectedDate&&<button className="secondary-button" onClick={startNew}>Add the first item</button>}</section>:<div className="todo-groups">{Object.entries(grouped).map(([date,items])=><section className="todo-group" key={date}><header className="todo-group-heading"><h2>{isTodo?dateLabel(date):title}</h2><span>{items.length}</span></header><div className="record-list">{items.map(record=><article className="card record-card" key={record.id}><div className="record-copy"><h2>{record.payload?.title||'Untitled item'}</h2>{record.payload?.details&&<p className="muted record-details">{record.payload.details}</p>}{isTodo&&record.payload?.due_date&&<span className="task-date-tag">{dateLabel(record.payload.due_date)}</span>}<time className="record-date" dateTime={record.updated_at}>Updated {new Intl.DateTimeFormat(undefined,{dateStyle:'medium'}).format(new Date(record.updated_at))}</time></div><div className="record-actions"><button className="icon-button" aria-label={`Edit ${record.payload?.title||'item'}`} onClick={()=>startEdit(record)}><Pencil size={16}/></button><button className="icon-button delete-button" aria-label={`Delete ${record.payload?.title||'item'}`} onClick={()=>remove(record)}><Trash2 size={16}/></button></div></article>)}</div></section>)}</div>}
  </>;
}
