// One official address for links: the old workers.dev address and www
// become https://morningcupnetworking.com. Other hosts (pull request
// previews, local copies) are left as they are.
const LIVE = "https://morningcupnetworking.com";
const OLD_HOSTS = new Set(["morning-cup.morningcupnetworking.workers.dev", "www.morningcupnetworking.com", "morningcupnetworking.com"]);

export function canonicalOrigin(origin: string): string {
  try {
    return OLD_HOSTS.has(new URL(origin).host) ? LIVE : origin;
  } catch {
    return origin;
  }
}
