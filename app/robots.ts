import type { MetadataRoute } from "next";
import { home } from "./site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: home + "sitemap.xml",
  };
}
