import {env} from 'cloudflare:workers';
import type defaults from '@/lib/questions.json';
export type SurveyRole=keyof typeof defaults;
// 암호는 저장소에 두지 않고 서버 환경변수로만 읽습니다.
const surveyVars:Record<SurveyRole,string>={teacher:'SURVEY_KEY_TEACHER',parent:'SURVEY_KEY_PARENT',student:'SURVEY_KEY_STUDENT',staff:'SURVEY_KEY_STAFF'};
const read=(name:string)=>((env as unknown as Record<string,string|undefined>)[name]||'').trim();
// 두 값을 해시한 뒤 끝까지 비교해 응답 시간으로 암호를 추측할 수 없게 합니다.
async function same(a:string,b:string){
 const enc=new TextEncoder();
 const [x,y]=(await Promise.all([a,b].map(v=>crypto.subtle.digest('SHA-256',enc.encode(v))))).map(v=>new Uint8Array(v));
 let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;
}
export async function isAdmin(req:Request){
 const key=read('ADMIN_KEY');
 return !!key&&same(req.headers.get('authorization')||'',`Bearer ${key}`);
}
// 통과하면 null, 막아야 하면 오류 응답을 돌려줍니다. 암호가 설정되지 않은 설문은 열리지 않습니다.
export async function denySurvey(req:Request,role:SurveyRole):Promise<Response|null>{
 const headers={'Cache-Control':'no-store'};
 const key=read(surveyVars[role]);
 if(!key)return Response.json({error:'설문 비밀번호가 아직 설정되지 않았습니다. 학교 담당자에게 문의해 주세요.',code:'not_configured'},{status:503,headers});
 let given='';try{given=decodeURIComponent(req.headers.get('x-survey-key')||'').trim()}catch{}
 if(!given)return Response.json({error:'설문 비밀번호가 필요합니다. 화면을 새로고침한 뒤 비밀번호를 입력해 주세요.',code:'locked'},{status:401,headers});
 if(!await same(given,key))return Response.json({error:'설문 비밀번호가 맞지 않습니다. 안내받은 비밀번호를 확인해 주세요.',code:'locked'},{status:401,headers});
 return null;
}
