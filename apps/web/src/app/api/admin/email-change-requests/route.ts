import { route } from "@/server/http";
import { listEmailChangeRequests } from "@/server/admin/password.service";

// AU15: email changes that wait for a second admin (new address masked)
export const GET = route({ auth: "required", roles: ["admin"] }, async () => ({ requests: await listEmailChangeRequests() }));
