import realBoundaries from "./egypt-adm1.json";

export type GovernorateDef = {
  nameEn: string;
  nameAr: string;
  pcode: string;
  inPoc: boolean;
  lat: number;
  lon: number;
};

export const GOVERNORATES: GovernorateDef[] = [
  { nameEn: "Cairo", nameAr: "القاهرة", pcode: "EG01", inPoc: true, lat: 30.0444, lon: 31.2357 },
  { nameEn: "Alexandria", nameAr: "الإسكندرية", pcode: "EG02", inPoc: true, lat: 31.2001, lon: 29.9187 },
  { nameEn: "Port Said", nameAr: "بورسعيد", pcode: "EG03", inPoc: false, lat: 31.2653, lon: 32.3019 },
  { nameEn: "Suez", nameAr: "السويس", pcode: "EG04", inPoc: false, lat: 29.9668, lon: 32.5498 },
  { nameEn: "Damietta", nameAr: "دمياط", pcode: "EG05", inPoc: false, lat: 31.4165, lon: 31.8133 },
  { nameEn: "Dakahlia", nameAr: "الدقهلية", pcode: "EG06", inPoc: false, lat: 31.0409, lon: 31.3785 },
  { nameEn: "Sharqia", nameAr: "الشرقية", pcode: "EG07", inPoc: false, lat: 30.7326, lon: 31.7195 },
  { nameEn: "Qalyubia", nameAr: "القليوبية", pcode: "EG08", inPoc: false, lat: 30.41, lon: 31.21 },
  { nameEn: "Kafr El Sheikh", nameAr: "كفر الشيخ", pcode: "EG09", inPoc: false, lat: 31.1107, lon: 30.9388 },
  { nameEn: "Gharbia", nameAr: "الغربية", pcode: "EG10", inPoc: false, lat: 30.8754, lon: 31.0335 },
  { nameEn: "Monufia", nameAr: "المنوفية", pcode: "EG11", inPoc: false, lat: 30.52, lon: 30.99 },
  { nameEn: "Beheira", nameAr: "البحيرة", pcode: "EG12", inPoc: false, lat: 30.8481, lon: 30.3436 },
  { nameEn: "Ismailia", nameAr: "الإسماعيلية", pcode: "EG13", inPoc: false, lat: 30.5965, lon: 32.2715 },
  { nameEn: "Giza", nameAr: "الجيزة", pcode: "EG14", inPoc: false, lat: 30.0131, lon: 31.2089 },
  { nameEn: "Beni Suef", nameAr: "بني سويف", pcode: "EG15", inPoc: false, lat: 29.0661, lon: 31.0994 },
  { nameEn: "Fayoum", nameAr: "الفيوم", pcode: "EG16", inPoc: false, lat: 29.3084, lon: 30.8428 },
  { nameEn: "Minya", nameAr: "المنيا", pcode: "EG17", inPoc: false, lat: 28.1099, lon: 30.7503 },
  { nameEn: "Assiut", nameAr: "أسيوط", pcode: "EG18", inPoc: false, lat: 27.1783, lon: 31.1859 },
  { nameEn: "Sohag", nameAr: "سوهاج", pcode: "EG19", inPoc: false, lat: 26.5591, lon: 31.6957 },
  { nameEn: "Qena", nameAr: "قنا", pcode: "EG20", inPoc: true, lat: 26.1551, lon: 32.716 },
  { nameEn: "Aswan", nameAr: "أسوان", pcode: "EG21", inPoc: false, lat: 24.0889, lon: 32.8998 },
  { nameEn: "Luxor", nameAr: "الأقصر", pcode: "EG22", inPoc: false, lat: 25.6872, lon: 32.6396 },
  { nameEn: "Red Sea", nameAr: "البحر الأحمر", pcode: "EG23", inPoc: false, lat: 26.5, lon: 34.2 },
  { nameEn: "New Valley", nameAr: "الوادي الجديد", pcode: "EG24", inPoc: false, lat: 25.44, lon: 28.5 },
  { nameEn: "Matrouh", nameAr: "مطروح", pcode: "EG25", inPoc: false, lat: 29.6, lon: 26.8 },
  { nameEn: "North Sinai", nameAr: "شمال سيناء", pcode: "EG27", inPoc: false, lat: 30.7, lon: 33.7 },
  { nameEn: "South Sinai", nameAr: "جنوب سيناء", pcode: "EG28", inPoc: false, lat: 28.8, lon: 34.0 },
];

export const EGYPT_GEOJSON = realBoundaries;
export const POC_GOVERNORATES = GOVERNORATES.filter((governorate) => governorate.inPoc).map((governorate) => governorate.nameEn);
