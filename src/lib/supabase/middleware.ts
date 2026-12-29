import {createServerClient,type SetAllCookies} from '@supabase/ssr';
import {NextResponse,type NextRequest} from 'next/server';

export async function updateSession(request:NextRequest){
  let response=NextResponse.next({request});
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url||!key)return response;
  const setAll: SetAllCookies = values => {
    values.forEach(({name,value})=>request.cookies.set(name,value));
    response=NextResponse.next({request});
    values.forEach(({name,value,options})=>response.cookies.set(name,value,options));
  };
  const supabase=createServerClient(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll}});
  const {data:{user}}=await supabase.auth.getUser();
  const protectedRoute=request.nextUrl.pathname.startsWith('/app');
  if(protectedRoute&&!user){const target=request.nextUrl.clone();target.pathname='/login';return NextResponse.redirect(target);}
  if(user){
    const {data:allowed,error}=await supabase.rpc('is_authorized_myspace_user');
    if(error||!allowed){await supabase.auth.signOut();const target=request.nextUrl.clone();target.pathname='/login';target.search='?error=This%20account%20is%20not%20authorized.';return NextResponse.redirect(target);}
  }
  return response;
}
