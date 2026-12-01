"use client";

import { Loading } from "../samples/states/States";
import { PIPELINE_VERBS } from "../samples/states/verbs";
import l from "./loader.module.css";

/** The loader under the gallery: the site's chevron with a shimmering
    page-load verb that changes every 1.1 s, as on the busy cursor. */
export function Loader() {
  return <span className={l.verbs}><Loading verbs={PIPELINE_VERBS} ms={1100} /></span>;
}
