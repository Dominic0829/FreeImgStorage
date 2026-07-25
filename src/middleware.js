import { auth } from "@/auth"


const ROOT = '/';
const PUBLIC_ROUTES = ['/'];
const DEFAULT_REDIRECT = '/login';
const LOGIN = '/login'
const API_ADMIN = "/api/admin"
const ADMIN_PAGE = "/admin"
const AUTH_API = "/api/enableauthapi"
const enableAuthapi = process.env.ENABLE_AUTH_API === 'true';

export default auth(async (req) => {
    const { nextUrl } = req;

    const role = req?.auth?.user?.role;

    const isAuthenticated = !!req.auth;
    const isAPI_ADMIN = nextUrl.pathname.startsWith(API_ADMIN);
    const isADMIN_PAGE = nextUrl.pathname.startsWith(ADMIN_PAGE);

    const isAuthAPI = nextUrl.pathname.startsWith(AUTH_API);

    if (!isAuthenticated) {
        if (isAPI_ADMIN) {
            return Response.json(
                { status: "fail", message: "You are not logged in by admin !", success: false },
                { status: 401 },
            )
        }
        else if (isADMIN_PAGE) {
            return Response.redirect(new URL(LOGIN, nextUrl));
        }
        else if (isAuthAPI) {
            if (enableAuthapi) {
                return Response.json(
                    { status: "fail", message: "You are not logged in by user !", success: false },
                    { status: 401 }
                );
            }
            else {
                return
            }
        }
        else {
            return
        }
    }

    if (role === 'admin') {
        return;
    }

    if (role === 'user') {
        // user 可進入後台頁面與所有 /api/admin/* API
        // 唯獨刪除功能不放行,擋在 middleware 這層,API route 內部也會再驗證一次
        const isDeleteAPI = nextUrl.pathname.startsWith('/api/admin/delete');

        if (isDeleteAPI) {
            return Response.json(
                { status: "fail", message: "Insufficient permission: cannot delete files", success: false },
                { status: 403 },
            );
        }

        return;
    }

})

export const config = {
    matcher: [
        "/admin/:path*",
        "/api/admin/:path*",
        "/api/enableauthapi/:path*"
    ],
};
