import { headers } from "next/headers";

export function getRequestOrigin() {
  try {
    const headersList = headers();
    const host = headersList?.get("host");
    const proto = headersList?.get("x-forwarded-proto");

    if (host) {
      // In local development, always use http://localhost:3000 as configured in backend whitelist
      if (host.includes("localhost") || host.includes("127.0.0.1")) {
        return "http://localhost:3000";
      }
      const protocol = proto || "https";
      return `${protocol}://${host}`;
    }
  } catch (error) {
    // headers() might throw outside request context (e.g. static generation or build time)
  }

  if (process.env.NODE_ENV === "development") {
    return "http://localhost:3000";
  }

  const defaultOrigin = process.env.NEXT_PUBLIC_DEFAULT_ORIGIN || "https://kw.ahmedalmaghribi.com";
  if (defaultOrigin.startsWith("http://") || defaultOrigin.startsWith("https://")) {
    return defaultOrigin;
  }
  return `https://${defaultOrigin}`;
}

export default getRequestOrigin;

