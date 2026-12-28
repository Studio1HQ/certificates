// Studio1 pages linked from the certificate site, tagged so visits show up in analytics.
const page = (path: string, from: string) => `https://www.studio1hq.com${path}?utm_source=certificates&utm_medium=${from}`;

export const studio1Links = (from: "home" | "certificate") => ({
  site: page("/", from),
  hackathons: page("/hackathons", from),
  community: page("/community", from),
});
