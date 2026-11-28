#!/usr/bin/env node
/**
 * Fetches real Creative Commons photographs for all 89 barangays of Cabanatuan City,
 * Nueva Ecija from Wikimedia Commons, downloads web-optimized 800px thumbnails to
 * apps/web/public/images/barangays/<slug>.jpg, and writes data/barangays.json.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const IMAGES_DIR = path.join(ROOT, "apps", "web", "public", "images", "barangays");
const MANIFEST_PATH = path.join(ROOT, "data", "barangays.json");
const USER_AGENT =
  "BetterCabanatuanEvents/1.0 (https://events.bettercabanatuan.org; civic open-source directory)";

const BARANGAYS = [
  { slug: "aduas-centro", name: "Aduas Centro (Aduas)", category: "Category:Aduas Centro, Cabanatuan City, Nueva Ecija", match: ["aduas centro", "aduas"] },
  { slug: "aduas-norte", name: "Aduas Norte", category: "Category:Aduas Norte and Aduas Sur, Cabanatuan City, Nueva Ecija", match: ["aduas norte", "norte"] },
  { slug: "aduas-sur", name: "Aduas Sur", category: "Category:Aduas Norte and Aduas Sur, Cabanatuan City, Nueva Ecija", match: ["aduas sur", "sur"] },
  { slug: "bagong-buhay", name: "Bagong Buhay", category: "Category:Bagong Buhay, Cabanatuan City, Nueva Ecija", match: ["bagong buhay"] },
  { slug: "bagong-sikat", name: "Bagong Sikat", category: "Category:Bagong Sikat, Cabanatuan City, Nueva Ecija", match: ["bagong sikat"] },
  { slug: "bakero", name: "Bakero", category: "Category:Bakero, Cabanatuan City, Nueva Ecija", match: ["bakero"] },
  { slug: "bakod-bayan", name: "Bakod Bayan", category: "Category:Bakod Bayan, Cabanatuan City, Nueva Ecija", match: ["bakod bayan"] },
  { slug: "balite", name: "Balite", category: "Category:Balite, Cabanatuan City, Nueva Ecija", match: ["balite"] },
  { slug: "bangad", name: "Bangad", category: "Category:Bangad, Cabanatuan City, Nueva Ecija", match: ["bangad"] },
  { slug: "bantug-bulalo", name: "Bantug Bulalo", category: "Category:Bantug Bulalo, Magsaysay Sur and Magsaysay Norte, Cabanatuan City, Nueva Ecija", match: ["bantug bulalo", "bulalo"] },
  { slug: "bantug-norte", name: "Bantug Norte", category: "Category:San Isidro (Poblacion) and Bantug Norte, Cabanatuan City, Nueva Ecija", match: ["bantug norte", "bantug"] },
  { slug: "barlis", name: "Barlis", category: "Category:Barlis, Cabanatuan City, Nueva Ecija", match: ["barlis"] },
  { slug: "barrera-district", name: "Barrera District (Poblacion)", isPoblacion: true, category: "Category:Barrera District (Poblacion), Cabanatuan City", match: ["barrera"] },
  { slug: "bernardo-district", name: "Bernardo District (Poblacion)", isPoblacion: true, category: "Category:Bernardo District (Poblacion), Cabanatuan City, Nueva Ecija", match: ["bernardo"] },
  { slug: "bitas", name: "Bitas", category: "Category:Bitas, Cabanatuan City, Nueva Ecija", match: ["bitas"] },
  { slug: "bonifacio-district", name: "Bonifacio District (Poblacion)", isPoblacion: true, category: "Category:Bonifacio District (Poblacion), Cabanatuan City, Nueva Ecija", match: ["bonifacio"] },
  { slug: "buliran", name: "Buliran", category: "Category:Buliran, Cabanatuan City, Nueva Ecija", match: ["buliran"] },
  { slug: "caalibangbangan", name: "Caalibangbangan", category: "Category:Caalibangbangan, Cabanatuan City", match: ["caalibangbangan"] },
  { slug: "cabu", name: "Cabu", category: "Category:Cabu, Cabanatuan City, Nueva Ecija", match: ["cabu"] },
  { slug: "calawagan", name: "Calawagan (Kalawagan)", category: "Category:Calawagan, Cabanatuan City, Nueva Ecija", match: ["calawagan", "kalawagan"] },
  { slug: "campo-tinio", name: "Campo Tinio", category: "Category:Camp Tinio, Cabanatuan City, Nueva Ecija", match: ["camp tinio", "campo tinio", "tinio"] },
  { slug: "caridad", name: "Caridad", category: "Category:Dicarma, Villa Ofelia and Caridad, Cabanatuan City, Nueva Ecija", match: ["caridad"] },
  { slug: "caudillo", name: "Caudillo", category: "Category:Caudillo, Cabanatuan City, Nueva Ecija", match: ["caudillo"] },
  { slug: "cinco-cinco", name: "Cinco-Cinco", category: "Category:Cinco-Cinco, Cabanatuan City, Nueva Ecija", match: ["cinco"] },
  { slug: "city-supermarket", name: "City Supermarket (Poblacion)", isPoblacion: true, category: "Category:City Supermarket (Poblacion), Cabanatuan City, Nueva Ecija", match: ["supermarket"] },
  { slug: "communal", name: "Communal", category: "Category:Communal, Cabanatuan City, Nueva Ecija", match: ["communal"] },
  { slug: "cruz-roja", name: "Cruz Roja", category: "Category:Cruz Roja, Cabanatuan City, Nueva Ecija", match: ["cruz roja"] },
  { slug: "daang-sarile", name: "Daang Sarile", category: "Category:Daan Sarile, Cabanatuan City, Nueva Ecija", match: ["daan sarile", "daang sarile", "sarile"] },
  { slug: "dalampang", name: "Dalampang", category: "Category:Dalampang, Cabanatuan City, Nueva Ecija", match: ["dalampang"] },
  { slug: "dicarma", name: "Dicarma (Poblacion)", isPoblacion: true, category: "Category:Dicarma, Villa Ofelia and Caridad, Cabanatuan City, Nueva Ecija", match: ["dicarma"] },
  { slug: "dimasalang", name: "Dimasalang (Poblacion)", isPoblacion: true, category: "Category:Dimasalang (Poblacion), Cabanatuan City, Nueva Ecija", match: ["dimasalang"] },
  { slug: "dionisio-s-garcia", name: "Dionisio S. Garcia", category: "Category:San Juan Accfa, D.S. Garcia and San Roque Sur, Cabanatuan City, Nueva Ecija", match: ["d.s. garcia", "d. s. garcia", "dionisio", "garcia"] },
  { slug: "fatima", name: "Fatima (Poblacion)", isPoblacion: true, category: "Category:Fatima and Rizdelis (Poblacion), Cabanatuan City, Nueva Ecija", match: ["fatima"] },
  { slug: "general-luna", name: "General Luna (Poblacion)", isPoblacion: true, category: "Category:General Luna (Poblacion) and Padre Burgos (Poblacion), Cabanatuan City, Nueva Ecija", match: ["general luna", "luna"] },
  { slug: "hermogenes-c-concepcion-sr", name: "Hermogenes C. Concepcion, Sr.", category: "Category:H. Concepcion, Sr., Cabanatuan City", match: ["concepcion"] },
  { slug: "ibabao-bana", name: "Ibabao Bana", category: "Category:Ibabao-Bana, Cabanatuan City, Nueva Ecija", match: ["ibabao"] },
  { slug: "imelda-district", name: "Imelda District", category: "Category:Imelda, Cabanatuan City", match: ["imelda"] },
  { slug: "isla", name: "Isla (Poblacion)", isPoblacion: true, category: "Category:Isla (Poblacion), Cabanatuan City, Nueva Ecija", match: ["isla"] },
  { slug: "kalikid-norte", name: "Kalikid Norte", category: "Category:Kalikid Norte, Cabanatuan City, Nueva Ecija", match: ["kalikid norte", "kalikid"] },
  { slug: "kalikid-sur", name: "Kalikid Sur", category: "Category:Kalikid Sur, Cabanatuan City, Nueva Ecija", match: ["kalikid sur", "kalikid"] },
  { slug: "kapitan-pepe", name: "Kapitan Pepe (Poblacion)", isPoblacion: true, category: "Category:Kapitan Pepe, Cabanatuan City, Nueva Ecija", match: ["kapitan pepe", "pepe"] },
  { slug: "lagare", name: "Lagare", category: "Category:Lagare, Cabanatuan City, Nueva Ecija", match: ["lagare"] },
  { slug: "lourdes", name: "Lourdes (Matungal-tungal)", category: "Category:Lourdes, Cabanatuan City, Nueva Ecija", match: ["lourdes", "matungal"] },
  { slug: "m-s-garcia", name: "M. S. Garcia", category: "Category:M.S. Garcia, Cabanatuan City", match: ["m.s. garcia", "m. s. garcia", "garcia"] },
  { slug: "mabini-extension", name: "Mabini Extension", category: "Category:Quezon District, Mabini Extension (Poblacion) and Mabini Homesite (Poblacion), Cabanatuan City, Nueva Ecija", match: ["mabini extension", "extension"] },
  { slug: "mabini-homesite", name: "Mabini Homesite", category: "Category:Quezon District, Mabini Extension (Poblacion) and Mabini Homesite (Poblacion), Cabanatuan City, Nueva Ecija", match: ["mabini homesite", "homesite"] },
  { slug: "macatbong", name: "Macatbong", category: "Category:Macatbong, Cabanatuan City, Nueva Ecija", match: ["macatbong"] },
  { slug: "magsaysay-district", name: "Magsaysay District", category: "Category:Bantug Bulalo, Magsaysay Sur and Magsaysay Norte, Cabanatuan City, Nueva Ecija", match: ["magsaysay norte", "magsaysay district", "norte"] },
  { slug: "magsaysay-south", name: "Magsaysay South", category: "Category:Bantug Bulalo, Magsaysay Sur and Magsaysay Norte, Cabanatuan City, Nueva Ecija", match: ["magsaysay sur", "magsaysay south", "sur"] },
  { slug: "maria-theresa", name: "Maria Theresa", category: "Category:Maria Theresa and San Roque Norte, Cabanatuan City, Nueva Ecija", match: ["maria theresa", "theresa"] },
  { slug: "matadero", name: "Matadero (Poblacion)", isPoblacion: true, category: "Category:Matadero (Poblacion), Cabanatuan City, Nueva Ecija", match: ["matadero"] },
  { slug: "mayapyap-norte", name: "Mayapyap Norte", category: "Category:Mayapyap Norte, Cabanatuan City, Nueva Ecija", match: ["mayapyap norte", "mayapyap"] },
  { slug: "mayapyap-sur", name: "Mayapyap Sur", category: "Category:Mayapyap Sur, Cabanatuan City, Nueva Ecija", match: ["mayapyap sur", "mayapyap"] },
  { slug: "melojavilla", name: "Melojavilla (Poblacion)", isPoblacion: true, category: "Category:Melojavilla (Poblacion), Vijandre District (Poblacion) and Sanbermicristi (Poblacion), Cabanatuan City, Nueva Ecija", match: ["melojavilla"] },
  { slug: "nabao", name: "Nabao (Poblacion)", isPoblacion: true, category: "Category:Nabao (Poblacion), Cabanatuan City, Nueva Ecija", match: ["nabao"] },
  { slug: "obrero", name: "Obrero", category: "Category:Obrero, Cabanatuan City, Nueva Ecija", match: ["obrero"] },
  { slug: "padre-burgos", name: "Padre Burgos (Poblacion)", isPoblacion: true, category: "Category:General Luna (Poblacion) and Padre Burgos (Poblacion), Cabanatuan City, Nueva Ecija", match: ["padre burgos", "burgos"] },
  { slug: "padre-crisostomo", name: "Padre Crisostomo", category: "Category:Padre Crisostomo (Poblacion), Cabanatuan City, Nueva Ecija", match: ["crisostomo"] },
  { slug: "pagas", name: "Pagas", category: "Category:Pagas, Cabanatuan City, Nueva Ecija", match: ["pagas"] },
  { slug: "palagay", name: "Palagay", category: "Category:Palagay, Cabanatuan City, Nueva Ecija", match: ["palagay"] },
  { slug: "pamaldan", name: "Pamaldan", category: "Category:Pamaldan, Cabanatuan City, Nueva Ecija", match: ["pamaldan"] },
  { slug: "pangatian", name: "Pangatian", category: "Category:Pangatian, Cabanatuan City, Nueva Ecija", match: ["pangatian"] },
  { slug: "patalac", name: "Patalac", category: "Category:Patalac, Cabanatuan City, Nueva Ecija", match: ["patalac"] },
  { slug: "polilio", name: "Polilio", category: "Category:Polilio, Cabanatuan City, Nueva Ecija", match: ["polilio"] },
  { slug: "pula", name: "Pula", category: "Category:Pula, Cabanatuan City, Nueva Ecija", match: ["pula"] },
  { slug: "quezon-district", name: "Quezon District (Poblacion)", isPoblacion: true, category: "Category:Quezon District, Mabini Extension (Poblacion) and Mabini Homesite (Poblacion), Cabanatuan City, Nueva Ecija", match: ["quezon district", "quezon"] },
  { slug: "rizdelis", name: "Rizdelis (Poblacion)", isPoblacion: true, category: "Category:Fatima and Rizdelis (Poblacion), Cabanatuan City, Nueva Ecija", match: ["rizdelis"] },
  { slug: "samon", name: "Samon", category: "Category:Samon, Cabanatuan City, Nueva Ecija", match: ["samon"] },
  { slug: "san-isidro", name: "San Isidro", category: "Category:San Isidro (Poblacion) and Bantug Norte, Cabanatuan City, Nueva Ecija", match: ["san isidro", "isidro"] },
  { slug: "san-josef-norte", name: "San Josef Norte", category: "Category:San Josef Norte and San Josef Sur, Cabanatuan City, Nueva Ecija", match: ["san josef norte", "norte"] },
  { slug: "san-josef-sur", name: "San Josef Sur", category: "Category:San Josef Norte and San Josef Sur, Cabanatuan City, Nueva Ecija", match: ["san josef sur", "sur"] },
  { slug: "san-juan-accfa", name: "San Juan (Accfa)", category: "Category:San Juan Accfa, D.S. Garcia and San Roque Sur, Cabanatuan City, Nueva Ecija", match: ["san juan", "accfa"] },
  { slug: "san-roque-norte", name: "San Roque Norte", category: "Category:Maria Theresa and San Roque Norte, Cabanatuan City, Nueva Ecija", match: ["san roque norte", "san roque"] },
  { slug: "san-roque-sur", name: "San Roque Sur", category: "Category:San Juan Accfa, D.S. Garcia and San Roque Sur, Cabanatuan City, Nueva Ecija", match: ["san roque sur", "san roque"] },
  { slug: "sanbermicristi", name: "Sanbermicristi (Poblacion)", isPoblacion: true, category: "Category:Melojavilla (Poblacion), Vijandre District (Poblacion) and Sanbermicristi (Poblacion), Cabanatuan City, Nueva Ecija", match: ["sanbermicristi"] },
  { slug: "sangitan", name: "Sangitan", category: "Category:Sangitan West (Poblacion) and Sangitan East, Cabanatuan City, Nueva Ecija", match: ["sangitan west", "west"] },
  { slug: "sangitan-east", name: "Sangitan East", category: "Category:Sangitan West (Poblacion) and Sangitan East, Cabanatuan City, Nueva Ecija", match: ["sangitan east", "east"] },
  { slug: "santa-arcadia", name: "Santa Arcadia", category: "Category:Santa Arcadia, Cabanatuan City, Nueva Ecija", match: ["santa arcadia", "arcadia"] },
  { slug: "sapang", name: "Sapang", category: "Category:Sapang, Cabanatuan City, Nueva Ecija", match: ["sapang"] },
  { slug: "santo-nino", name: "Santo Niño", category: "Category:Santo Niño, Cabanatuan City, Nueva Ecija", match: ["santo niño", "santo nino", "sto. niño", "sto nino"] },
  { slug: "sumacab-este", name: "Sumacab Este", category: "Category:Sumacab Este, Cabanatuan City", match: ["sumacab este", "este"] },
  { slug: "sumacab-norte", name: "Sumacab Norte", category: "Category:Sumacab Norte, Cabanatuan City, Nueva Ecija", match: ["sumacab norte", "norte"] },
  { slug: "sumacab-south", name: "Sumacab South", category: "Category:Sumacab Sur, Cabanatuan City, Nueva Ecija", match: ["sumacab sur", "sumacab south", "sur"] },
  { slug: "talipapa", name: "Talipapa", category: "Category:Talipapa, Cabanatuan City, Nueva Ecija", match: ["talipapa"] },
  { slug: "valdefuente", name: "Valdefuente", category: "Category:Valdefuente, Cabanatuan City, Nueva Ecija", match: ["valdefuente"] },
  { slug: "valle-cruz", name: "Valle Cruz", category: "Category:Valle Cruz, Cabanatuan City, Nueva Ecija", match: ["valle cruz"] },
  { slug: "vijandre-district", name: "Vijandre District (Poblacion)", isPoblacion: true, category: "Category:Melojavilla (Poblacion), Vijandre District (Poblacion) and Sanbermicristi (Poblacion), Cabanatuan City, Nueva Ecija", match: ["vijandre"] },
  { slug: "villa-ofelia-caridad", name: "Villa Ofelia-Caridad", category: "Category:Dicarma, Villa Ofelia and Caridad, Cabanatuan City, Nueva Ecija", match: ["villa ofelia", "ofelia"] },
  { slug: "zulueta-district", name: "Zulueta District (Poblacion)", isPoblacion: true, category: "Category:Zulueta, Cabanatuan City, Nueva Ecija", match: ["zulueta"] },
];

const LANDMARK_KEYWORDS = ["hall", "welcome", "arch", "church", "chapel", "plaza", "landmark", "school", "shrine", "bridge", "barangay"];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url) {
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.ok) return res.json();
    if (res.status === 429 || res.status >= 500) {
      await sleep(attempt * 1500);
      continue;
    }
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  throw new Error(`Failed after retries: ${url}`);
}

async function listCategoryFiles(categoryTitle, depth = 0) {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&list=categorymembers` +
    `&cmtitle=${encodeURIComponent(categoryTitle)}&cmtype=file|subcat&cmlimit=200&format=json`;
  const data = await fetchJson(url);
  const members = data.query?.categorymembers || [];
  let files = members
    .filter((m) => m.ns === 6 && /\.(jpe?g|png|webp)$/i.test(m.title))
    .map((m) => m.title);

  if (files.length < 3 && depth < 1) {
    const subcats = members.filter((m) => m.ns === 14).slice(0, 3);
    for (const sub of subcats) {
      const subFiles = await listCategoryFiles(sub.title, depth + 1);
      files = files.concat(subFiles);
    }
  }
  return files;
}

function scoreFilename(title, matchKeywords, usedFiles) {
  const lower = title.toLowerCase();
  let score = 0;
  if (usedFiles.has(title)) score -= 1000;
  for (let i = 0; i < matchKeywords.length; i++) {
    if (lower.includes(matchKeywords[i])) {
      score += 100 - i * 15;
    }
  }
  for (const kw of LANDMARK_KEYWORDS) {
    if (lower.includes(kw)) score += 15;
  }
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) score += 5;
  return score;
}

async function getImageInfos(fileTitles) {
  const result = new Map();
  for (let i = 0; i < fileTitles.length; i += 40) {
    const batch = fileTitles.slice(i, i + 40);
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo` +
      `&iiprop=url|extmetadata|mime&iiurlwidth=800&titles=${encodeURIComponent(batch.join("|"))}&format=json`;
    const data = await fetchJson(url);
    const pages = Object.values(data.query?.pages || {});
    for (const page of pages) {
      const info = page.imageinfo?.[0];
      if (!info) continue;
      const meta = info.extmetadata || {};
      const stripHtml = (s) => (s ? s.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() : "");
      result.set(page.title, {
        thumbUrl: info.thumburl || info.url,
        fullUrl: info.url,
        descriptionUrl: info.descriptionurl,
        artist: stripHtml(meta.Artist?.value) || "Wikimedia Commons contributor",
        license: stripHtml(meta.LicenseShortName?.value) || "CC BY-SA",
      });
    }
    await sleep(200);
  }
  return result;
}

async function downloadImage(url, destPath) {
  try {
    const stat = await fs.stat(destPath);
    if (stat.size > 4000) return "cached";
  } catch {}

  for (let attempt = 1; attempt <= 5; attempt++) {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1000) throw new Error(`Image too small (${buf.length} bytes)`);
      await fs.writeFile(destPath, buf);
      return "downloaded";
    }
    if (res.status === 429 || res.status >= 500) {
      const wait = attempt * 2000;
      await sleep(wait);
      continue;
    }
    throw new Error(`Download HTTP ${res.status} for ${url}`);
  }
  throw new Error(`Failed download after retries: ${url}`);
}

async function main() {
  await fs.mkdir(IMAGES_DIR, { recursive: true });
  await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });

  console.log(`Listing Wikimedia Commons files across ${BARANGAYS.length} barangays...`);

  const uniqueCategories = [...new Set(BARANGAYS.map((b) => b.category))];
  const categoryFiles = new Map();

  for (let i = 0; i < uniqueCategories.length; i += 6) {
    const slice = uniqueCategories.slice(i, i + 6);
    const results = await Promise.all(
      slice.map(async (cat) => [cat, await listCategoryFiles(cat)])
    );
    for (const [cat, files] of results) {
      categoryFiles.set(cat, files);
    }
    await sleep(150);
  }

  // Pick best distinct photo for each barangay
  const usedFiles = new Set();
  const selections = [];
  const missing = [];

  for (const brgy of BARANGAYS) {
    const files = categoryFiles.get(brgy.category) || [];
    if (files.length === 0) {
      missing.push(brgy);
      continue;
    }
    const ranked = [...files].sort(
      (a, b) => scoreFilename(b, brgy.match, usedFiles) - scoreFilename(a, brgy.match, usedFiles)
    );
    const chosen = ranked[0];
    usedFiles.add(chosen);
    selections.push({ brgy, fileTitle: chosen });
  }

  // Fallback search for any barangay whose category happened to be empty
  for (const brgy of missing) {
    const q = `${brgy.name.replace(/\([^)]*\)/g, "").trim()} Cabanatuan`;
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&list=search&srnamespace=6` +
      `&srsearch=${encodeURIComponent(q)}&srlimit=10&format=json`;
    const data = await fetchJson(url);
    const hit = (data.query?.search || []).find(
      (s) => /\.(jpe?g|png)$/i.test(s.title) && !usedFiles.has(s.title)
    );
    if (hit) {
      usedFiles.add(hit.title);
      selections.push({ brgy, fileTitle: hit.title });
    } else {
      console.warn(`No Wikimedia photo found for ${brgy.name}`);
      selections.push({ brgy, fileTitle: null });
    }
  }

  // Sort back to alphabetical barangay order
  const orderMap = new Map(BARANGAYS.map((b, idx) => [b.slug, idx]));
  selections.sort((a, b) => orderMap.get(a.brgy.slug) - orderMap.get(b.brgy.slug));

  const validTitles = selections.map((s) => s.fileTitle).filter(Boolean);
  console.log(`Fetching image metadata for ${validTitles.length} files...`);
  const infoMap = await getImageInfos(validTitles);

  const manifest = [];
  let downloaded = 0;
  let cached = 0;
  let failed = 0;

  // Polite concurrency = 3 to respect Wikimedia Commons rate limits
  const CONCURRENCY = 3;
  let cursor = 0;

  async function worker() {
    while (cursor < selections.length) {
      const idx = cursor++;
      const { brgy, fileTitle } = selections[idx];
      const info = fileTitle ? infoMap.get(fileTitle) : null;
      const destFile = `${brgy.slug}.jpg`;
      const destPath = path.join(IMAGES_DIR, destFile);

      let localImagePath = null;
      if (info?.thumbUrl) {
        try {
          const status = await downloadImage(info.thumbUrl, destPath);
          if (status === "downloaded") {
            downloaded++;
            await sleep(250);
          } else {
            cached++;
          }
          localImagePath = `/images/barangays/${destFile}`;
        } catch (err) {
          failed++;
          console.error(`Failed ${brgy.slug}: ${err.message}`);
        }
      } else {
        failed++;
      }

      manifest[idx] = {
        slug: brgy.slug,
        name: brgy.name,
        isPoblacion: Boolean(brgy.isPoblacion),
        imageUrl: localImagePath || info?.thumbUrl || null,
        remoteImageUrl: info?.thumbUrl || null,
        wikimediaFile: fileTitle,
        imageSourceUrl: info?.descriptionUrl || null,
        imageAttribution: info?.artist || null,
        imageLicense: info?.license || null,
      };
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");
  console.log(
    `Done! Total: ${manifest.length} | Downloaded: ${downloaded} | Cached: ${cached} | Failed: ${failed}`
  );
  console.log(`Manifest saved to ${MANIFEST_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
