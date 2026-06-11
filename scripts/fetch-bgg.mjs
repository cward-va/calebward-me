#!/usr/bin/env node
/**
 * Fetch a BGG user's collection at BUILD TIME and write a flat JSON file
 * that the site reads statically. No client-side BGG calls ever.
 *
 * Usage:
 *   $env:BGG_TOKEN = "your registered BGG XML API token"
 *   npm run fetch-bgg
 *
 * Output: src/data/games.json
 *
 * Why build-time: the BGG XML API is slow, asynchronous (returns HTTP 202
 * "request accepted, will be processed" before the data is ready), and
 * rate-limited. Running it during builds keeps the user-facing page fast
 * and resilient.
 *
 * Why a token: BGG requires registered applications to authenticate
 * /xmlapi2/* requests (anonymous requests get HTTP 401). Register at
 * https://boardgamegeek.com/using_the_xml_api to obtain a token; it is
 * sent as `Authorization: Bearer <token>`. Keep the token out of source
 * control — pass it via the BGG_TOKEN env var.
 */

import { XMLParser } from "fast-xml-parser";
import { writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, "..");
const OUTPUT_PATH = resolve(REPO_ROOT, "src/data/games.json");

const USERNAME = process.env.BGG_USERNAME || "doogly";
const TOKEN = process.env.BGG_TOKEN || "";
const REQUEST_DELAY_MS = 5_000;        // BGG rate-limits aggressively
const COLLECTION_RETRY_DELAY_MS = 5_000;
const COLLECTION_MAX_RETRIES = 10;
const THING_BATCH_SIZE = 20;

const COLLECTION_URL = `https://boardgamegeek.com/xmlapi2/collection?username=${encodeURIComponent(
  USERNAME,
)}&own=1&stats=1`;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "",
  // Treat link/name/result lists as arrays even when only one element is
  // present, so downstream code doesn't need defensive branching. The
  // isAttribute guard matters: without it, ATTRIBUTES named e.g. "name"
  // (like <poll name="suggested_numplayers">) also get wrapped in arrays,
  // which silently breaks string comparisons downstream.
  isArray: (tagName, _jPath, _isLeaf, isAttribute) =>
    !isAttribute &&
    ["item", "link", "name", "result", "results"].includes(tagName),
});

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchText(url) {
  const headers = {
    "User-Agent": "calebward.me static build script",
    Accept: "application/xml, text/xml, */*",
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(url, { headers, redirect: "follow" });
  return { status: res.status, text: await res.text() };
}

function bailOnAuth(status, where) {
  if (status !== 401) return;
  console.error(
    `\n${where} returned HTTP 401 (unauthorized).\n` +
      `BGG requires registered applications to authenticate /xmlapi2/* requests.\n` +
      `\n` +
      `Fix:\n` +
      `  1. Register for API access: https://boardgamegeek.com/using_the_xml_api\n` +
      `  2. Re-run with your token attached:\n` +
      `       $env:BGG_TOKEN = "<your token>"\n` +
      `       npm run fetch-bgg\n` +
      (TOKEN
        ? `\n(A token WAS provided — it may be invalid, expired, or revoked.)\n`
        : `\n(No BGG_TOKEN was set for this run.)\n`),
  );
  process.exit(2);
}

/**
 * The collection endpoint is asynchronous. First request typically returns
 * HTTP 202 with a "request accepted" message; we poll until 200.
 */
async function fetchCollection() {
  for (let attempt = 1; attempt <= COLLECTION_MAX_RETRIES; attempt++) {
    process.stdout.write(
      `  → collection request, attempt ${attempt}/${COLLECTION_MAX_RETRIES}... `,
    );
    const { status, text } = await fetchText(COLLECTION_URL);

    if (status === 200) {
      console.log("ok");
      return text;
    }
    if (status === 202) {
      console.log("queued (HTTP 202), waiting");
      await sleep(COLLECTION_RETRY_DELAY_MS);
      continue;
    }
    bailOnAuth(status, "Collection fetch");
    throw new Error(`Collection fetch failed: HTTP ${status}`);
  }
  throw new Error(
    `Collection fetch never returned 200 after ${COLLECTION_MAX_RETRIES} attempts`,
  );
}

async function fetchThingBatch(ids, attempt = 1) {
  const MAX_ATTEMPTS = 3;
  const url = `https://boardgamegeek.com/xmlapi2/thing?id=${ids.join(",")}&stats=1`;
  const { status, text } = await fetchText(url);
  if (status === 200) return text;
  // Retry on 401: Cloudflare can issue a stale-cookie 401 then accept the
  // next request with the rotated cookie we just ingested.
  if (status === 401 && attempt < MAX_ATTEMPTS) {
    console.log(`    HTTP 401, retrying in 8s (attempt ${attempt + 1}/${MAX_ATTEMPTS})`);
    await sleep(8_000);
    return fetchThingBatch(ids, attempt + 1);
  }
  if (status !== 200) {
    bailOnAuth(status, "Thing fetch");
    throw new Error(
      `Thing fetch failed for ids ${ids.join(",")}: HTTP ${status}`,
    );
  }
  return text;
}

function asArray(value) {
  if (value == null) return [];
  return Array.isArray(value) ? value : [value];
}

function toNumberOr(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * BGG double-encodes entities in attribute values (the raw XML contains
 * e.g. value="Prisoner&amp;#039;s Dilemma"). The XML parser decodes the
 * first layer (&amp; → &), leaving literal "&#039;" in the string. This
 * second pass cleans those up.
 */
function decodeEntities(s) {
  if (typeof s !== "string") return s;
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function primaryName(nameField) {
  const arr = asArray(nameField);
  if (arr.length === 0) return "";
  const primary = arr.find((n) => n.type === "primary");
  return decodeEntities((primary ?? arr[0])?.value ?? "");
}

/**
 * Build the suggested_numplayers map: { "2": "Best" | "Recommended" |
 * "Not Recommended" }. BGG provides per-count vote tallies; we pick the
 * winner. If a count has zero votes (or the poll is empty), it's omitted.
 */
function parsePlayerCountPoll(polls) {
  const pollsArr = asArray(polls);
  const poll = pollsArr.find((p) => p.name === "suggested_numplayers");
  const out = {};
  if (!poll) return out;

  const results = asArray(poll.results);
  for (const bucket of results) {
    const count = bucket.numplayers;
    if (!count) continue;
    const inner = asArray(bucket.result);
    let best = null;
    let bestVotes = -1;
    for (const entry of inner) {
      const votes = toNumberOr(entry.numvotes, 0);
      if (votes > bestVotes) {
        bestVotes = votes;
        best = entry.value;
      }
    }
    if (bestVotes > 0 && best) {
      out[String(count)] = best;
    }
  }
  return out;
}

function parseThing(thing) {
  const id = String(thing.id);
  const itemType = thing.type; // "boardgame" | "boardgameexpansion"
  const name = primaryName(thing.name);
  const thumbnail = thing.thumbnail || "";
  const yearPublished = toNumberOr(thing.yearpublished?.value, null);
  const minPlayers = toNumberOr(thing.minplayers?.value, null);
  const maxPlayers = toNumberOr(thing.maxplayers?.value, null);
  const playingTime = toNumberOr(thing.playingtime?.value, 0);
  const minPlayTime = toNumberOr(thing.minplaytime?.value, 0);
  const maxPlayTime = toNumberOr(thing.maxplaytime?.value, 0);

  const stats = thing.statistics?.ratings ?? {};
  const average = toNumberOr(stats.average?.value, 0);
  const bayesAverage = toNumberOr(stats.bayesaverage?.value, 0);
  const averageWeight = toNumberOr(stats.averageweight?.value, 0);
  const numWeights = toNumberOr(stats.numweights?.value, 0);

  const links = asArray(thing.link);
  const mechanics = links
    .filter((l) => l.type === "boardgamemechanic")
    .map((l) => decodeEntities(l.value))
    .filter(Boolean);
  const categories = links
    .filter((l) => l.type === "boardgamecategory")
    .map((l) => decodeEntities(l.value))
    .filter(Boolean);

  const playerCountPoll = parsePlayerCountPoll(thing.poll);

  return {
    id,
    itemType,
    name,
    thumbnail,
    yearPublished,
    minPlayers,
    maxPlayers,
    playingTime,
    minPlayTime,
    maxPlayTime,
    average,
    bayesAverage,
    averageWeight,
    numWeights,
    mechanics,
    categories,
    playerCountPoll,
  };
}

async function main() {
  console.log(`Fetching BGG collection for username: ${USERNAME}`);

  console.log("\n[1/3] Collection endpoint (which games you own)");
  const collectionXml = await fetchCollection();
  const collectionDoc = parser.parse(collectionXml);
  const ownedItems = asArray(collectionDoc.items?.item);
  const ids = ownedItems.map((it) => String(it.objectid)).filter(Boolean);
  console.log(`  Found ${ids.length} owned items.`);

  if (ids.length === 0) {
    throw new Error("Collection returned 0 owned items — refusing to overwrite games.json");
  }

  console.log("\n[2/3] Thing endpoint (per-game details, batched)");
  const batches = [];
  for (let i = 0; i < ids.length; i += THING_BATCH_SIZE) {
    batches.push(ids.slice(i, i + THING_BATCH_SIZE));
  }

  const games = [];
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    console.log(`  → batch ${i + 1}/${batches.length} (${batch.length} ids)`);
    const xml = await fetchThingBatch(batch);
    const doc = parser.parse(xml);
    const items = asArray(doc.items?.item);
    for (const item of items) {
      games.push(parseThing(item));
    }
    // Sequential, with a generous delay; BGG bans aggressive callers.
    if (i < batches.length - 1) {
      await sleep(REQUEST_DELAY_MS);
    }
  }

  console.log(`  Parsed ${games.length} games.`);

  // Drop games with no usable rating (defensive — these would be excluded
  // from the table anyway, no point shipping them).
  const usable = games.filter((g) => g.bayesAverage > 0 || g.average > 0);
  console.log(`  ${usable.length} games have a usable rating.`);

  console.log("\n[3/3] Writing", OUTPUT_PATH);
  await mkdir(dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(
    OUTPUT_PATH,
    JSON.stringify(
      {
        username: USERNAME,
        fetchedAt: new Date().toISOString(),
        games: usable,
      },
      null,
      2,
    ),
  );
  console.log("  Done.");
}

main().catch((err) => {
  console.error("\nfetch-bgg failed:", err.message);
  process.exit(1);
});
