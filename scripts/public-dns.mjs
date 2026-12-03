// Local workaround only: resolve hostnames through public DNS (Google, Cloudflare)
// when the network's own DNS can't find a new Neon endpoint yet.
// Use it with: NODE_OPTIONS="--import ./scripts/public-dns.mjs"
import dns from "node:dns";
import { Agent, setGlobalDispatcher } from "undici";

const resolver = new dns.Resolver();
resolver.setServers(["8.8.8.8", "1.1.1.1"]);

function lookup(hostname, options, callback) {
  dns.lookup(hostname, options, (err, address, family) => {
    if (!err) return callback(null, address, family);
    resolver.resolve4(hostname, (err2, addresses) => {
      if (err2 || !addresses.length) return callback(err);
      if (options && options.all) return callback(null, addresses.map((a) => ({ address: a, family: 4 })));
      callback(null, addresses[0], 4);
    });
  });
}

setGlobalDispatcher(new Agent({ connect: { lookup } }));
