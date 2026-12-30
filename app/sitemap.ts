import type { MetadataRoute } from "next";
import { home } from "./site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: home }];
}
