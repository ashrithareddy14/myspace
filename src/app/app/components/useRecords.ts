'use client';

import {useMemo,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';
import {createBrowserClient} from '@supabase/ssr';
import type {AppRecord} from './SectionManager';

const columns='id,record_type,payload,created_at,updated_at';

export default function useRecords(section:string,initialRecords:AppRecord[],loadError:string){
  const supabase=useMemo(()=>createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!),[]);
  const router=useRouter();
  const [records,setRecords]=useState(initialRecords);
  const [error,setError]=useState(loadError);
  const writes=useRef<Promise<unknown>>(Promise.resolve());

  async function add(payload:AppRecord['payload']){
    setError('');
    const {data,error:writeError}=await supabase.from('app_records').insert({record_type:section,payload}).select(columns).single();
    if(writeError){setError(writeError.message);return false}
    setRecords(current=>[data as AppRecord,...current]);
    router.refresh();
    return true;
  }

  // Shown at once; writes run one after another so quick changes cannot overwrite each other.
  function update(record:AppRecord,payload:AppRecord['payload']){
    setError('');
    const show=(value:AppRecord['payload'])=>setRecords(current=>current.map(item=>item.id===record.id?{...item,payload:value}:item));
    show(payload);
    const write=writes.current.then(async()=>{
      const {error:writeError}=await supabase.from('app_records').update({payload}).eq('id',record.id).eq('record_type',section);
      if(writeError){setError(writeError.message);show(record.payload);return false}
      router.refresh();
      return true;
    });
    writes.current=write;
    return write;
  }

  async function remove(record:AppRecord){
    if(!window.confirm(`Delete “${record.payload.title||'this item'}”?`))return false;
    setError('');
    setRecords(current=>current.filter(item=>item.id!==record.id));
    const {error:writeError}=await supabase.from('app_records').delete().eq('id',record.id).eq('record_type',section);
    if(writeError){setError(writeError.message);setRecords(current=>[record,...current]);return false}
    router.refresh();
    return true;
  }

  return {supabase,records,error,setError,add,update,remove};
}
