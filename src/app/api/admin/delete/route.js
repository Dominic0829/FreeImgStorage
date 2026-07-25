import { getRequestContext } from '@cloudflare/next-on-pages';
import { auth } from '@/auth';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400', // 24 hours
  'Content-Type': 'application/json'
};

export const runtime = 'edge';

export async function DELETE(request) {
  // 二次驗證: 不依賴 middleware,直接在 API 內確認角色
  // 目的: 防止繞過前端或未來 middleware 改動造成漏洞,直接打這支 API 刪檔
  const session = await auth();
  if (session?.user?.role !== 'admin') {
    return Response.json({
      "code": 403,
      "success": false,
      "message": "Insufficient permission: cannot delete files",
    }, {
      status: 403,
      headers: corsHeaders,
    })
  }

  let { name } = await request.json()
  const { env, cf, ctx } = getRequestContext();
  try {
    const setData = await env.IMG.prepare(`DELETE FROM imginfo WHERE url='${name}'`).run()
    return Response.json({
      "code": 200,
      "success": true,
      "message": setData.success,
    });

  } catch (error) {
    return Response.json({
      "code": 500,
      "success": false,
      "message": error.message,
    }, {
      status: 500,
      headers: corsHeaders,
    })
  }
}
