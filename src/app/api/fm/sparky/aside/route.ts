import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  buildContextualSparkyLines,
  hasSparkyAsideContext,
  mergeSparkyAsideContext,
  parseCityState,
  resolveStateLabel,
} from "../../../../../lib/coaches/sparky-aside-context";
import { pickRandomSparkyAsideLine } from "../../../../../lib/coaches/sparky-aside-lines";
import { createSupabaseServerClient } from "../../../../../lib/supabase/server";

export const runtime = "nodejs";

const HELLO_SALUT_TIMEOUT_MS = 2_500;

async function fetchHelloSalut(countryCode: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), HELLO_SALUT_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://hellosalut.stefanbohacek.com/?lang=eng&ccode=${encodeURIComponent(countryCode)}`,
      {
        cache: "force-cache",
        next: { revalidate: 86_400 },
        signal: controller.signal,
      },
    );

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as { hello?: string };
    return typeof payload.hello === "string" ? payload.hello : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const pathname = requestUrl.searchParams.get("path") ?? undefined;
  const headerList = await headers();

  const country = headerList.get("x-vercel-ip-country") ?? undefined;
  const region = headerList.get("x-vercel-ip-country-region") ?? undefined;
  const city = headerList.get("x-vercel-ip-city") ?? undefined;

  const geoContext = mergeSparkyAsideContext({
    city: city ?? undefined,
    state: country === "US" ? resolveStateLabel(region) ?? undefined : undefined,
    stateAbbrev: country === "US" ? region ?? undefined : undefined,
    country,
    pathname,
    source: region || city || country ? "geo" : "none",
  });

  let intakeContext = mergeSparkyAsideContext({ pathname, source: "none" });

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const [intakeResult, profileResult] = await Promise.all([
        supabase.from("user_intake").select("q_responses").eq("user_id", user.id).maybeSingle(),
        supabase.from("user_profiles").select("display_name,full_name").eq("user_id", user.id).maybeSingle(),
      ]);

      const responses = (intakeResult.data?.q_responses ?? {}) as Record<string, string | string[]>;
      const cityState = typeof responses.city_state === "string" ? responses.city_state : "";
      const skill = typeof responses.skills_top === "string" ? responses.skills_top : "";
      const parsed = parseCityState(cityState);
      const profileName = profileResult.data?.display_name || profileResult.data?.full_name || "";
      const firstName = profileName.trim().split(/\s+/)[0] || undefined;

      intakeContext = mergeSparkyAsideContext({
        ...parsed,
        skill: skill || undefined,
        firstName,
        pathname,
        source: cityState || skill || firstName ? "intake" : "none",
      });
    }
  }

  const context = mergeSparkyAsideContext(
    geoContext,
    intakeContext.source === "intake" ? intakeContext : undefined,
    { pathname },
  );

  if (context.country && context.country !== "US") {
    const helloSalut = await fetchHelloSalut(context.country);
    if (helloSalut) {
      context.helloSalut = helloSalut;
    }
  }

  const contextualLines = buildContextualSparkyLines(context);
  const hasContext = hasSparkyAsideContext(context);

  return NextResponse.json({
    ok: true,
    hasContext,
    source: intakeContext.source === "intake" ? "intake" : geoContext.source === "geo" ? "geo" : "none",
    context: {
      city: context.city ?? null,
      state: context.state ?? null,
      country: context.country ?? null,
      skill: context.skill ?? null,
      firstName: context.firstName ?? null,
    },
    lines: hasContext ? contextualLines : [],
    fallback: pickRandomSparkyAsideLine(),
  });
}