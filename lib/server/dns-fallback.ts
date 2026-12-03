import dns from "node:dns";
import { Agent, setGlobalDispatcher } from "undici";

// Some networks' DNS can't resolve new Neon endpoints for a while. If the system
// resolver fails, retry the lookup through public DNS (Google, Cloudflare).
// When the system resolver works, as on any normal host, this changes nothing.
export function installDnsFallback() {
  const resolver = new dns.Resolver();
  resolver.setServers(["8.8.8.8", "1.1.1.1"]);

  type Callback = (err: NodeJS.ErrnoException | null, address: string | dns.LookupAddress[], family?: number) => void;

  function lookup(hostname: string, options: dns.LookupOptions, callback: Callback) {
    dns.lookup(hostname, options, (err, address, family) => {
      if (!err) return callback(null, address as string | dns.LookupAddress[], family);
      resolver.resolve4(hostname, (err2, addresses) => {
        if (err2 || !addresses.length) return callback(err, "", 0);
        if (options?.all) return callback(null, addresses.map((a) => ({ address: a, family: 4 })));
        callback(null, addresses[0], 4);
      });
    });
  }

  setGlobalDispatcher(new Agent({ connect: { lookup: lookup as never } }));
}
