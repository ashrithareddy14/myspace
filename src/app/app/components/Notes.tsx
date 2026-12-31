'use client';

import {useState,type FormEvent} from 'react';
import {Pin,Trash2} from 'lucide-react';
import Sheet from './Sheet';
import useRecords from './useRecords';
import type {AppRecord} from './SectionManager';

const colors=['white','yellow','blue','pink','green'];

export default function Notes({initialRecords,loadError}:{initialRecords:AppRecord[];loadError:string}){
  const {records,error,add,update,remove}=useRecords('notes',initialRecords,loadError);
  const [search,setSearch]=useState('');
  const [title,setTitle]=useState('');
  const [body,setBody]=useState('');
  const [openId,setOpenId]=useState('');
  const [draft,setDraft]=useState<AppRecord['payload']>({});
  const open=records.find(record=>record.id===openId);
  const shown=records.filter(record=>`${record.payload.title??''} ${record.payload.details??''}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a,b)=>Number(Boolean(b.payload.pinned))-Number(Boolean(a.payload.pinned))||b.created_at.localeCompare(a.created_at));

  async function create(event:FormEvent){
    event.preventDefault();
    if(!title.trim()&&!body.trim())return;
    if(await add({title:title.trim(),details:body.trim(),color:'white'})){setTitle('');setBody('')}
  }

  // Closing the note saves it, so there is nothing to remember to press.
  function close(){
    if(open&&JSON.stringify(draft)!==JSON.stringify(open.payload))void update(open,draft);
    setOpenId('');
  }

  return <>
    <header className="section-heading"><h1 className="page-title">Notes</h1><input className="plain-input search-inline" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search notes"/></header>
    {error&&<p className="error section-error">{error}</p>}
    <form className="card composer" onSubmit={create}>
      <input value={title} onChange={event=>setTitle(event.target.value)} placeholder="Title" aria-label="Note title"/>
      <textarea value={body} onChange={event=>setBody(event.target.value)} rows={Math.min(10,Math.max(2,body.split('\n').length))} placeholder="Take a note…" aria-label="Note text"/>
      {(title.trim()||body.trim())&&<button className="primary">Keep note</button>}
    </form>
    <div className="notes-wall">{shown.map(record=><article key={record.id} className={`paper paper-${record.payload.color||'white'}`}>
      <button type="button" className="paper-open" onClick={()=>{setDraft(record.payload);setOpenId(record.id)}}>
        <strong>{record.payload.title}</strong><span>{record.payload.details}</span>
      </button>
      <button type="button" className={`icon-button pin${record.payload.pinned?' pinned':''}`} aria-label={record.payload.pinned?'Unpin note':'Pin note'} aria-pressed={Boolean(record.payload.pinned)} onClick={()=>update(record,{...record.payload,pinned:!record.payload.pinned})}><Pin size={15}/></button>
    </article>)}</div>
    {open&&<Sheet title="Note" className={`paper-${draft.color||'white'}`} onClose={close}><div className="sheet-form">
      <input className="plain-input" value={draft.title??''} onChange={event=>setDraft({...draft,title:event.target.value})} placeholder="Title" aria-label="Note title"/>
      <textarea className="plain-input" rows={12} value={draft.details??''} onChange={event=>setDraft({...draft,details:event.target.value})} aria-label="Note text"/>
      <div className="swatches">{colors.map(color=><button type="button" key={color} className={`paper-${color}${(draft.color||'white')===color?' chosen':''}`} aria-label={`${color} note`} onClick={()=>setDraft({...draft,color})}/>)}
        <button type="button" className="icon-button delete-button" aria-label="Delete note" onClick={async()=>{if(await remove(open))setOpenId('')}}><Trash2 size={16}/></button>
        <button type="button" className="primary" onClick={close}>Done</button>
      </div>
    </div></Sheet>}
  </>;
}
