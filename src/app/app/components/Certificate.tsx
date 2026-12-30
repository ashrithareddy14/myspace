'use client';

import {useState,type ChangeEvent,type FormEvent} from 'react';
import type {SupabaseClient} from '@supabase/supabase-js';
import {ExternalLink,FileText,Upload,X} from 'lucide-react';
import type {AppRecord} from './SectionManager';

export const bucket='myspace-private';
// Only types that are safe to open in the browser.
const allowed=['application/pdf','image/png','image/jpeg','image/webp'];

type Props={record:AppRecord;supabase:SupabaseClient;onToggle:()=>void;onSave:(payload:AppRecord['payload'])=>Promise<boolean>};

export default function Certificate({record,supabase,onToggle,onSave}:Props){
  const {done,link,file_path:path,file_name:fileName}=record.payload;
  const [linkValue,setLinkValue]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');

  async function addLink(event:FormEvent){
    event.preventDefault();
    const value=linkValue.trim();
    const url=/^https?:\/\//i.test(value)?value:`https://${value}`;
    if(!value||!URL.canParse(url)){setError('Enter a valid web link.');return}
    setError('');setBusy(true);
    if(await onSave({...record.payload,link:url}))setLinkValue('');
    setBusy(false);
  }

  async function upload(event:ChangeEvent<HTMLInputElement>){
    const input=event.currentTarget;
    const file=input.files?.[0];
    input.value='';
    if(!file)return;
    if(!allowed.includes(file.type)){setError('Upload a PDF, PNG, JPG or WEBP file.');return}
    if(file.size>20*1024*1024){setError('File must be under 20 MB.');return}
    setError('');setBusy(true);
    const {data:{session}}=await supabase.auth.getSession();
    if(!session){setError('Please sign in again.');setBusy(false);return}
    const target=`${session.user.id}/certifications/${record.id}/${Date.now()}-${file.name.replace(/[^\w.-]+/g,'_')}`;
    const {error:uploadError}=await supabase.storage.from(bucket).upload(target,file,{contentType:file.type});
    if(uploadError)setError(uploadError.message);
    else if(!await onSave({...record.payload,file_path:target,file_name:file.name}))await supabase.storage.from(bucket).remove([target]);
    else if(path)await supabase.storage.from(bucket).remove([path]);
    setBusy(false);
  }

  // Downloads through the signed-in session, so no shareable link to the file is ever created.
  async function view(){
    const tab=window.open('','_blank');
    const {data,error:readError}=await supabase.storage.from(bucket).download(path!);
    if(readError||!tab){tab?.close();setError(readError?.message??'Allow pop-ups to view the file.');return}
    tab.location.href=URL.createObjectURL(data);
  }

  async function removeFile(){
    if(!window.confirm(`Remove “${fileName}”?`))return;
    const {file_path,file_name,...rest}=record.payload;
    if(await onSave(rest))await supabase.storage.from(bucket).remove([path!]);
  }

  function removeLink(){
    const {link:removed,...rest}=record.payload;
    void onSave(rest);
  }

  return <div className="certificate">
    <label className="cert-done"><input type="checkbox" checked={Boolean(done)} onChange={onToggle}/>{done?'Completed':'Mark as done'}</label>
    {(link||path)&&<div className="cert-proofs">
      {link&&<span className="cert-chip"><a href={link} target="_blank" rel="noopener noreferrer"><ExternalLink size={14}/> Open link</a><button type="button" aria-label="Remove link" onClick={removeLink}><X size={14}/></button></span>}
      {path&&<span className="cert-chip"><button type="button" onClick={view}><FileText size={14}/> {fileName}</button><button type="button" aria-label="Remove file" onClick={removeFile}><X size={14}/></button></span>}
    </div>}
    {done&&<div className="cert-add">
      <form onSubmit={addLink}><input aria-label="Certificate or badge link" value={linkValue} onChange={event=>setLinkValue(event.target.value)} placeholder={link?'Replace badge link':'Paste certificate or badge link'}/><button className="secondary-button" disabled={busy||!linkValue.trim()}>Save link</button></form>
      <label className="secondary-button cert-upload"><Upload size={15}/> {busy?'Please wait…':path?'Replace file':'Upload PDF or image'}<input type="file" accept={allowed.join(',')} onChange={upload} disabled={busy}/></label>
    </div>}
    {error&&<p className="error">{error}</p>}
  </div>;
}
