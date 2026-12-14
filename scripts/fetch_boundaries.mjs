import { mkdir, writeFile } from "node:fs/promises";

const source = "https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/EGY/ADM1/geoBoundaries-EGY-ADM1_simplified.geojson";
const namesByIso = {
  "EG-C": "Cairo", "EG-ALX": "Alexandria", "EG-PTS": "Port Said", "EG-SUZ": "Suez",
  "EG-DT": "Damietta", "EG-DK": "Dakahlia", "EG-SHR": "Sharqia", "EG-KB": "Qalyubia",
  "EG-KFS": "Kafr El Sheikh", "EG-GH": "Gharbia", "EG-MNF": "Monufia", "EG-BH": "Beheira",
  "EG-IS": "Ismailia", "EG-GZ": "Giza", "EG-BNS": "Beni Suef", "EG-FYM": "Fayoum",
  "EG-MN": "Minya", "EG-AST": "Assiut", "EG-SHG": "Sohag", "EG-KN": "Qena",
  "EG-ASN": "Aswan", "EG-LX": "Luxor", "EG-BA": "Red Sea", "EG-WAD": "New Valley",
  "EG-MT": "Matrouh", "EG-SIN": "North Sinai", "EG-JS": "South Sinai",
};
const arabic = {
  Cairo: "القاهرة", Alexandria: "الإسكندرية", "Port Said": "بورسعيد", Suez: "السويس",
  Damietta: "دمياط", Dakahlia: "الدقهلية", Sharqia: "الشرقية", Qalyubia: "القليوبية",
  "Kafr El Sheikh": "كفر الشيخ", Gharbia: "الغربية", Monufia: "المنوفية", Beheira: "البحيرة",
  Ismailia: "الإسماعيلية", Giza: "الجيزة", "Beni Suef": "بني سويف", Fayoum: "الفيوم",
  Minya: "المنيا", Assiut: "أسيوط", Sohag: "سوهاج", Qena: "قنا", Aswan: "أسوان",
  Luxor: "الأقصر", "Red Sea": "البحر الأحمر", "New Valley": "الوادي الجديد", Matrouh: "مطروح",
  "North Sinai": "شمال سيناء", "South Sinai": "جنوب سيناء",
};
const pcodes = ["EG01","EG02","EG03","EG04","EG05","EG06","EG07","EG08","EG09","EG10","EG11","EG12","EG13","EG14","EG15","EG16","EG17","EG18","EG19","EG20","EG21","EG22","EG23","EG24","EG25","EG27","EG28"];
const response = await fetch(source);
if (!response.ok) throw new Error(`Boundary download failed: ${response.status}`);
const input = await response.json();
if (input.features?.length !== 27) throw new Error(`Expected 27 ADM1 features, received ${input.features?.length}`);
const used = new Set();
const features = input.features.map((feature) => {
  const iso = feature.properties.shapeISO;
  const name = namesByIso[iso];
  if (!name || used.has(name)) throw new Error(`Unmapped or duplicate ADM1 ISO code: ${iso} (${feature.properties.shapeName})`);
  used.add(name);
  const index = Object.values(namesByIso).indexOf(name);
  return {
    type: "Feature",
    properties: {
      name, adm1_name: name, adm1_name1: arabic[name], name_ar: arabic[name], pcode: pcodes[index],
      shapeISO: iso, source_name: feature.properties.shapeName,
      attribution: "geoBoundaries / OpenStreetMap contributors, ODbL 1.0",
    },
    geometry: feature.geometry,
  };
});
if (used.size !== 27) throw new Error(`Only ${used.size} canonical governorates matched`);
const output = {
  type: "FeatureCollection",
  name: "egypt-adm1-geoboundaries-2017",
  metadata: {
    boundaryID: "EGY-ADM1-46179711", boundaryYear: "2017", units: 27,
    source: "geoBoundaries gbOpen, OpenStreetMap/Wambacher",
    license: "Open Data Commons Open Database License 1.0",
    sourceURL: source,
  },
  features: features.sort((a, b) => a.properties.name.localeCompare(b.properties.name)),
};
await mkdir("src/data", { recursive: true });
await mkdir("public/geo", { recursive: true });
await writeFile("src/data/egypt-adm1.json", `${JSON.stringify(output)}\n`);
await writeFile("public/geo/egypt-adm1.geojson", `${JSON.stringify(output, null, 2)}\n`);
console.log(`Real Egypt ADM1 boundaries written: ${features.length} features, ${Buffer.byteLength(JSON.stringify(output))} bytes`);
console.log(features.map((feature) => `${feature.properties.shapeISO}=${feature.properties.name}`).join("\n"));
