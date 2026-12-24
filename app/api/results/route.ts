import {isAdmin} from '@/lib/access';
import {getDb} from '@/db';
import {responses} from '@/db/schema';
export async function POST(req:Request){
 if(!await isAdmin(req))return Response.json({error:'관리자 암호를 확인해 주세요.'},{status:401});
 const rows=await getDb().select().from(responses);return Response.json(rows,{headers:{'Cache-Control':'no-store'}});
}
