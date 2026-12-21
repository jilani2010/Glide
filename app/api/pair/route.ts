import { env } from "cloudflare:workers";
import { pairingRequest } from "../../../lib/transport.mjs";

export function POST(request: Request) {
  return pairingRequest(request, env.DB);
}
export function OPTIONS(request: Request) {
  return pairingRequest(request, env.DB);
}
