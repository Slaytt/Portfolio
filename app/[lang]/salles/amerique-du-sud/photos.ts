/*
 * L'accrochage : les photos dans l'ordre du voyage, et leur place au mur.
 * Lieux et descriptions sont dans les dictionnaires (`expo.photos`).
 *
 * `mur` : la place sur ordinateur, dans une grille de 12 colonnes
 * (col-start : où ça commence, col-span : la largeur, mt : décalage vers le bas).
 */

import type { StaticImageData } from "next/image";
import type { Dictionary } from "@/dictionaries/fr";
import p0332 from "./photos/0332.jpg";
import p0413 from "./photos/0413.jpg";
import p0428 from "./photos/0428.jpg";
import p0888 from "./photos/0888.jpg";
import p0903 from "./photos/0903.jpg";
import p0952 from "./photos/0952.jpg";
import p1243 from "./photos/1243.jpg";
import p1488 from "./photos/1488.jpg";
import p1678 from "./photos/1678.jpg";
import p1689 from "./photos/1689.jpg";
import p1914 from "./photos/1914.jpg";
import p2393 from "./photos/2393.jpg";
import p2717 from "./photos/2717.jpg";

type Photo = {
  id: keyof Dictionary["expo"]["photos"];
  image: StaticImageData;
  date: string;
  reglages: string;
  mur: string;
};

export const photos: Photo[] = [
  { id: "p0332", image: p0332, date: "2026-07-07", reglages: "25 mm · f/13 · 1/125 s · ISO 400", mur: "lg:col-span-9" },
  { id: "p0413", image: p0413, date: "2026-07-08", reglages: "21 mm · f/5.6 · 1/1400 s · ISO 160", mur: "lg:col-span-4" },
  { id: "p0428", image: p0428, date: "2026-07-08", reglages: "33 mm · f/6.3 · 1/2000 s · ISO 160", mur: "lg:col-start-6 lg:col-span-7 lg:mt-32" },
  { id: "p0888", image: p0888, date: "2026-07-22", reglages: "33 mm · f/22 · 1/180 s · ISO 400", mur: "lg:col-span-6" },
  { id: "p0903", image: p0903, date: "2026-07-22", reglages: "33 mm · f/22 · 1/180 s · ISO 640", mur: "lg:col-start-8 lg:col-span-5 lg:mt-24" },
  { id: "p0952", image: p0952, date: "2026-07-22", reglages: "33 mm · f/22 · 1/60 s · ISO 160", mur: "lg:col-span-12" },
  { id: "p1243", image: p1243, date: "2026-08-13", reglages: "25 mm · f/16 · 1/160 s · ISO 250", mur: "lg:col-start-2 lg:col-span-5" },
  { id: "p1488", image: p1488, date: "2026-09-02", reglages: "14 mm · f/16 · 1/180 s · ISO 250", mur: "lg:col-start-8 lg:col-span-4 lg:mt-40" },
  { id: "p1678", image: p1678, date: "2026-09-08", reglages: "25 mm · f/18 · 1/400 s · ISO 4000", mur: "lg:col-span-5" },
  { id: "p1689", image: p1689, date: "2026-09-08", reglages: "33 mm · f/18 · 1/125 s · ISO 500", mur: "lg:col-start-6 lg:col-span-7 lg:mt-32" },
  { id: "p1914", image: p1914, date: "2026-09-17", reglages: "33 mm · f/18 · 1/180 s · ISO 640", mur: "lg:col-start-3 lg:col-span-8" },
  { id: "p2393", image: p2393, date: "2026-10-04", reglages: "31 mm · f/22 · 1/125 s · ISO 640", mur: "lg:col-span-7" },
  { id: "p2717", image: p2717, date: "2026-11-02", reglages: "13 mm · f/22 · 1/8 s · ISO 160", mur: "lg:col-start-9 lg:col-span-4 lg:mt-32" },
];
