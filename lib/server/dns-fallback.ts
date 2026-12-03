import dns from "node:dns";
import { Agent, setGlobalDispatcher } from "undici";

// Some networks' DNS can't resolve new Neon endpoints for a while. If the system
// resolver fails, retry the lookup through public DNS (Google, Cloudflare).
// When the system resolver works, as on any normal host, this changes nothing.
// Answers are cached, and hosts the system resolver can't find skip straight to
// public DNS, so only the first request pays for a failed lookup.
type Address = { address: string; family: number };
const cache = new Map<string, { addresses: Address[]; until: number }>();
const systemFails = new Set<string>();
const TTL = 5 * 60 * 1000;

export function installDnsFallback() {
  const resolver = new dns.Resolver();
  resolver.setServers(["8.8.8.8", "1.1.1.1"]);

  type Callback = (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void;

  function reply(options: dns.LookupOptions, addresses: Address[], callback: Callback) {
    if (options?.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  }

  function viaPublic(hostname: string, options: dns.LookupOptions, callback: Callback, original?: NodeJS.ErrnoException) {
    resolver.resolve4(hostname, (err, list) => {
      if (err || !list.length) return callback(original ?? err, "", 0);
      const addresses = list.map((a) => ({ address: a, family: 4 }));
      cache.set(hostname, { addresses, until: Date.now() + TTL });
      reply(options, addresses, callback);
    });
  }

  function lookup(hostname: string, options: dns.LookupOptions, callback: Callback) {
    const hit = cache.get(hostname);
    if (hit && hit.until > Date.now()) return reply(options, hit.addresses, callback);
    if (systemFails.has(hostname)) return viaPublic(hostname, options, callback);
    dns.lookup(hostname, options, (err, address, family) => {
      if (!err) return callback(null, address as string | dns.LookupAddress[], family);
      systemFails.add(hostname);
      viaPublic(hostname, options, callback, err);
    });
  }

  // Keep connections to the database open between requests.
  setGlobalDispatcher(new Agent({ connect: { lookup: lookup as never }, keepAliveTimeout: 60_000, keepAliveMaxTimeout: 300_000 }));
}
