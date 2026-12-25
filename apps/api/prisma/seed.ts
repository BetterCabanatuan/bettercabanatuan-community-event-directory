import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

interface BarangaySeedRecord {
  slug: string;
  name: string;
  isPoblacion: boolean;
  imageUrl: string | null;
  remoteImageUrl: string | null;
  wikimediaFile: string | null;
  imageSourceUrl: string | null;
  imageAttribution: string | null;
  imageLicense: string | null;
}

function daysFromNow(days: number, hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function main() {
  const manifestPath = path.resolve(__dirname, "../../../data/barangays.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `Missing ${manifestPath}. Run "npm run fetch:barangay-images" first.`
    );
  }

  const barangays: BarangaySeedRecord[] = JSON.parse(
    fs.readFileSync(manifestPath, "utf8")
  );

  console.log(`Seeding ${barangays.length} Cabanatuan City barangays...`);
  const barangayIdBySlug = new Map<string, number>();

  for (const b of barangays) {
    const record = await prisma.barangay.upsert({
      where: { slug: b.slug },
      update: {
        name: b.name,
        isPoblacion: b.isPoblacion,
        imageUrl: b.imageUrl,
        remoteImageUrl: b.remoteImageUrl,
        wikimediaFile: b.wikimediaFile,
        imageSourceUrl: b.imageSourceUrl,
        imageAttribution: b.imageAttribution,
        imageLicense: b.imageLicense,
      },
      create: {
        slug: b.slug,
        name: b.name,
        isPoblacion: b.isPoblacion,
        imageUrl: b.imageUrl,
        remoteImageUrl: b.remoteImageUrl,
        wikimediaFile: b.wikimediaFile,
        imageSourceUrl: b.imageSourceUrl,
        imageAttribution: b.imageAttribution,
        imageLicense: b.imageLicense,
      },
    });
    barangayIdBySlug.set(b.slug, record.id);
  }

  const sampleEvents = [
    {
      slug: "sumacab-este-free-anti-rabies-and-medical-mission",
      title: "Free Anti-Rabies Vaccination & Barangay Medical Mission",
      description:
        "Bring your pets (dogs & cats 3 months and older) for free anti-rabies vaccination alongside free blood pressure checks, general consultations, and maintenance medicine distribution for residents of Barangay Sumacab Este and nearby communities.",
      category: "HEALTH_SERVICES",
      organizerName: "Barangay Council of Sumacab Este & City Vet Office",
      organizerType: "BARANGAY_LGU",
      venue: "Sumacab Este Covered Court, Cabanatuan City",
      startAt: daysFromNow(0, 8, 0),
      endAt: daysFromNow(0, 14, 0),
      isFree: true,
      isCityWide: false,
      barangaySlug: "sumacab-este",
      mapsQuery: "Sumacab Este Covered Court, Cabanatuan City, Nueva Ecija",
    },
    {
      slug: "kapitan-pepe-sk-inter-barangay-basketball-finals",
      title: "SK Inter-Barangay Basketball Championship Finals",
      description:
        "Cheer for our youth athletes at the Sangguniang Kabataan Championship Game! Junior and Senior divisions tip off at 5:30 PM with live commentary and awarding ceremonies right after.",
      category: "SK_SPORTS",
      organizerName: "SK Council of Kapitan Pepe",
      organizerType: "SK_COUNCIL",
      venue: "Kapitan Pepe Basketball Court & Plaza",
      startAt: daysFromNow(0, 17, 30),
      endAt: daysFromNow(0, 21, 0),
      isFree: true,
      isCityWide: false,
      barangaySlug: "kapitan-pepe",
      mapsQuery: "Kapitan Pepe, Cabanatuan City, Nueva Ecija",
    },
    {
      slug: "sangitan-fiesta-night-market-and-variety-show",
      title: "Barangay Fiesta Night Market & Local Band Showcase",
      description:
        "Celebrate the annual fiesta with local street food stalls, Cabanatuan longganisa grillers, artisanal booths, and live music from homegrown Nueva Ecija bands.",
      category: "FIESTA_CULTURE",
      organizerName: "Barangay Sangitan Fiesta Committee",
      organizerType: "BARANGAY_LGU",
      venue: "Sangitan West Open Grounds",
      startAt: daysFromNow(1, 18, 0),
      endAt: daysFromNow(1, 22, 30),
      isFree: true,
      isCityWide: false,
      barangaySlug: "sangitan",
      mapsQuery: "Sangitan, Cabanatuan City, Nueva Ecija",
    },
    {
      slug: "cabanatuan-peso-city-wide-job-fair",
      title: "PESO Cabanatuan City-Wide Job Fair & Skills Matching",
      description:
        "Over 40 local and regional employers hiring on the spot across BPO, retail, healthcare, engineering, and hospitality. Bring multiple copies of your resume, ballpen, and valid government ID.",
      category: "LIVELIHOOD_CIVIC",
      organizerName: "Cabanatuan City PESO",
      organizerType: "CITY_LGU",
      venue: "Freedom Park Auditorium, Cabanatuan City",
      startAt: daysFromNow(1, 9, 0),
      endAt: daysFromNow(1, 16, 0),
      isFree: true,
      isCityWide: true,
      barangaySlug: "general-luna",
      mapsQuery: "Freedom Park, Cabanatuan City, Nueva Ecija",
    },
    {
      slug: "aduas-norte-community-bloodletting-drive",
      title: "Dugong Alay: Community Bloodletting & Wellness Check",
      description:
        "Partnering with Philippine Red Cross Nueva Ecija Chapter. Healthy donors aged 18–65 are welcome. Free snacks and wellness screening provided for all walk-in volunteers.",
      category: "HEALTH_SERVICES",
      organizerName: "Barangay Aduas Norte Health Center & Red Cross NE",
      organizerType: "BARANGAY_LGU",
      venue: "Aduas Norte Barangay Hall Multi-Purpose Covered Area",
      startAt: daysFromNow(2, 8, 30),
      endAt: daysFromNow(2, 13, 0),
      isFree: true,
      isCityWide: false,
      barangaySlug: "aduas-norte",
      mapsQuery: "Aduas Norte, Cabanatuan City, Nueva Ecija",
    },
    {
      slug: "mabini-homesite-youth-digital-literacy-bootcamp",
      title: "SK Youth Digital Literacy & Web Basics Workshop",
      description:
        "Hands-on weekend workshop introducing Cabanatuan students and out-of-school youth to Canva pubmat design, spreadsheet basics, and safe online freelancing.",
      category: "SK_SPORTS",
      organizerName: "SK Mabini Homesite & BetterCabanatuan Volunteers",
      organizerType: "SK_COUNCIL",
      venue: "Mabini Homesite Youth Hub / Barangay Session Hall",
      startAt: daysFromNow(2, 13, 30),
      endAt: daysFromNow(2, 17, 0),
      isFree: true,
      isCityWide: false,
      barangaySlug: "mabini-homesite",
      mapsQuery: "Mabini Homesite, Cabanatuan City, Nueva Ecija",
    },
    {
      slug: "kalikid-sur-riverbank-cleanup-and-tree-planting",
      title: "Bayanihan Clean-Up Drive & Native Tree Planting",
      description:
        "Join barangay tanods, youth volunteers, and civic groups for a morning clean-up and planting of 200 native narra and bamboo saplings. Bring reusable water bottles and gloves.",
      category: "LIVELIHOOD_CIVIC",
      organizerName: "Kalikid Sur Environmental Brigade",
      organizerType: "COMMUNITY",
      venue: "Kalikid Sur Barangay Hall Assembly Area",
      startAt: daysFromNow(3, 6, 30),
      endAt: daysFromNow(3, 10, 30),
      isFree: true,
      isCityWide: false,
      barangaySlug: "kalikid-sur",
      mapsQuery: "Kalikid Sur, Cabanatuan City, Nueva Ecija",
    },
    {
      slug: "city-supermarket-batutay-msme-weekend-market",
      title: "Cabanatuan Longganisa & Local MSME Weekend Fair",
      description:
        "Support local makers! Taste authentic Cabanatuan Batutay & Garlic Longganisa, fresh Nueva Ecija rice varieties, kakanin, and handicrafts from 89-barangay micro-entrepreneurs.",
      category: "FIESTA_CULTURE",
      organizerName: "Cabanatuan City Cooperative & MSME Council",
      organizerType: "CITY_LGU",
      venue: "Old Public Market Plaza, City Supermarket (Urban)",
      startAt: daysFromNow(4, 7, 0),
      endAt: daysFromNow(4, 18, 0),
      isFree: true,
      isCityWide: true,
      barangaySlug: "city-supermarket",
      mapsQuery: "Cabanatuan City Supermarket, Nueva Ecija",
    },
    {
      slug: "pangatian-heritage-walk-and-shrine-tour",
      title: "Camp Pangatian Historical Heritage Walk & Open Tour",
      description:
        "Guided community tour honoring the history of the 1945 Raid of Cabanatuan. Ideal for students, families, and local history enthusiasts.",
      category: "FIESTA_CULTURE",
      organizerName: "Pangatian Heritage Volunteers",
      organizerType: "COMMUNITY",
      venue: "Camp Pangatian Memorial Shrine, Barangay Pangatian",
      startAt: daysFromNow(5, 8, 0),
      endAt: daysFromNow(5, 11, 30),
      isFree: true,
      isCityWide: true,
      barangaySlug: "pangatian",
      mapsQuery: "Camp Pangatian Memorial Shrine, Cabanatuan City",
    },
    {
      slug: "caalibangbangan-general-barangay-assembly",
      title: "Quarterly Barangay Assembly & Public Budget Briefing",
      description:
        "Open public assembly covering the barangay infrastructure updates, peace & order report, disaster preparedness schedule, and open forum for resident concerns.",
      category: "LIVELIHOOD_CIVIC",
      organizerName: "Sangguniang Barangay ng Caalibangbangan",
      organizerType: "BARANGAY_LGU",
      venue: "Caalibangbangan Barangay Gymnasium",
      startAt: daysFromNow(6, 9, 0),
      endAt: daysFromNow(6, 12, 0),
      isFree: true,
      isCityWide: false,
      barangaySlug: "caalibangbangan",
      mapsQuery: "Caalibangbangan, Cabanatuan City, Nueva Ecija",
    },
  ];

  console.log(`Seeding ${sampleEvents.length} sample community events...`);
  for (const ev of sampleEvents) {
    const barangayId = barangayIdBySlug.get(ev.barangaySlug) ?? null;
    await prisma.event.upsert({
      where: { slug: ev.slug },
      update: {
        title: ev.title,
        description: ev.description,
        category: ev.category,
        organizerName: ev.organizerName,
        organizerType: ev.organizerType,
        venue: ev.venue,
        startAt: ev.startAt,
        endAt: ev.endAt,
        isFree: ev.isFree,
        isCityWide: ev.isCityWide,
        mapsQuery: ev.mapsQuery,
        barangayId,
        status: "PUBLISHED",
      },
      create: {
        slug: ev.slug,
        title: ev.title,
        description: ev.description,
        category: ev.category,
        organizerName: ev.organizerName,
        organizerType: ev.organizerType,
        venue: ev.venue,
        startAt: ev.startAt,
        endAt: ev.endAt,
        isFree: ev.isFree,
        isCityWide: ev.isCityWide,
        mapsQuery: ev.mapsQuery,
        barangayId,
        status: "PUBLISHED",
      },
    });
  }

  console.log("Seed completed successfully.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
