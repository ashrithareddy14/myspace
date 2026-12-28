import {createServerClient} from '@supabase/ssr';
import {NextResponse,type NextRequest} from 'next/server';

export async function updateSession(request:NextRequest){
  let response=NextResponse.next({request});
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if(!url||!key)return response;
  const supabase=createServerClient(url,key,{cookies:{getAll:()=>request.cookies.getAll(),setAll(values){values.forEach(({name,value})=>request.cookies.set(name,value));response=NextResponse.next({request});values.forEach(({name,value,options})=>response.cookies.set(name,value,options));}}});
  const {data:{user}}=await supabase.auth.getUser();
  const protectedRoute=request.nextUrl.pathname.startsWith('/app')||request.nextUrl.pathname.startsWith('/mfa');
  if(protectedRoute&&!user){const target=request.nextUrl.clone();target.pathname='/login';return NextResponse.redirect(target);}
  if(user){
    const {data:allowed,error}=await supabase.rpc('is_authorized_myspace_user');
    if(error||!allowed){await supabase.auth.signOut();const target=request.nextUrl.clone();target.pathname='/login';target.search='?error=This%20account%20is%20not%20authorized.';return NextResponse.redirect(target);}
    const {data}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if(protectedRoute&&request.nextUrl.pathname!='/mfa'&&data?.nextLevel==='aal2'&&data.currentLevel!=='aal2'){const target=request.nextUrl.clone();target.pathname='/mfa';return NextResponse.redirect(target);}
  }
  return response;
}
