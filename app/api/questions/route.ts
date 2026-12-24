import {getDb} from '@/db';
import {questionOverrides} from '@/db/schema';
import defaults from '@/lib/questions.json';
import {denySurvey,isAdmin,type SurveyRole} from '@/lib/access';
const noStore={'Cache-Control':'no-store'};
// 첫 화면용: 문항 수만 공개합니다.
export async function GET(){
 return Response.json({counts:Object.fromEntries(Object.entries(defaults).map(([role,list])=>[role,list.length]))},{headers:noStore});
}
// 문항 내용: 해당 설문 비밀번호 또는 관리자 암호가 있어야 합니다.
export async function POST(req:Request){
 try{
  const b:any=await req.json().catch(()=>null);
  const role=typeof b?.role==='string'&&Object.hasOwn(defaults,b.role)?b.role as SurveyRole:null;
  if(!await isAdmin(req)){
   if(!role)return Response.json({error:'요청이 올바르지 않습니다.'},{status:400,headers:noStore});
   const denied=await denySurvey(req,role);if(denied)return denied;
  }
  const rows=await getDb().select().from(questionOverrides);
  const data:Record<string,unknown>={...defaults};const revisions:Record<string,string>={teacher:'original',parent:'original',student:'original',staff:'original'};
  for(const row of rows){if(row.role in defaults){data[row.role]=JSON.parse(row.questions).map((question:{section:string})=>({...question,section:question.section==='특성화고 교육'?'기타(학교유형, 특성에 따른 세부영역)':question.section}));revisions[row.role]=row.revision}}
  if(role)return Response.json({data:{[role]:data[role]},revisions:{[role]:revisions[role]}},{headers:noStore});
  return Response.json({data,revisions},{headers:noStore});
 }catch{return Response.json({error:'설문 문항을 불러오지 못했습니다. 다시 시도해 주세요.'},{status:503,headers:noStore})}
}
