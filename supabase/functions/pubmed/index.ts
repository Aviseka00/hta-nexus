import { createClient } from "npm:@supabase/supabase-js@2";
const origin="https://aviseka00.github.io";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{...cors,"Cache-Control":"no-store"}});
Deno.serve(async(req)=>{
if(req.method==="OPTIONS")return new Response(null,{headers:cors});
if(req.method!=="POST")return reply({error:"Method not allowed"},405);
try{
const token=req.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
if(!token)return reply({error:"Sign in required"},401);
const key=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default||Deno.env.get("SUPABASE_ANON_KEY")||"";
const client=createClient(Deno.env.get("SUPABASE_URL")!,key,{auth:{persistSession:false}});
const {data,error}=await client.auth.getUser(token);
if(error||!data.user)return reply({error:"Invalid session"},401);
const body=await req.json();
const term=typeof body.term==="string"?body.term.trim():"";
if(!term||term.length>1000)return reply({error:"Invalid search query"},400);
const apiKey=Deno.env.get("NCBI_API_KEY");if(!apiKey)return reply({error:"NCBI secret not configured"},503);
const base="https://eutils.ncbi.nlm.nih.gov/entrez/eutils/";
const p=new URLSearchParams({db:"pubmed",term,retmode:"json",retmax:"20",api_key:apiKey,tool:"hta_nexus"});
const r=await fetch(base+"esearch.fcgi?"+p,{signal:AbortSignal.timeout(15000)});
if(!r.ok)return reply({error:"NCBI unavailable"},502);
const j=await r.json();const ids=j.esearchresult?.idlist||[];
if(!ids.length)return reply({count:j.esearchresult?.count||"0",xml:"<PubmedArticleSet/>"});
const f=await fetch(base+"efetch.fcgi?"+new URLSearchParams({db:"pubmed",id:ids.join(","),retmode:"xml",api_key:apiKey}),{signal:AbortSignal.timeout(15000)});
if(!f.ok)return reply({error:"NCBI unavailable"},502);
return reply({count:j.esearchresult.count,xml:await f.text()});
}catch{return reply({error:"Request failed"},500)}
});
