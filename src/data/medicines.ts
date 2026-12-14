export type MedicineDef = {
  inn: string;
  strength: string;
  dosageForm: string;
  awaClass: "Access" | "Watch" | "Reserve";
  essentialClass: string;
  manufacturer: string;
  tradeName: string;
  gtin: string;
};

const manufacturers = [
  "EIPICO", "Pharco", "Amoun", "Sedico", "Hikma Egypt", "Eva Pharma",
  "October Pharma", "Delta Pharma", "Memphis", "Nile Pharma", "Adwia", "Apex Pharma",
];

const raw = `Adrenaline|1 mg/mL|Injection|Access|Emergency & critical care
Amoxicillin|500 mg|Capsule|Access|Anti-infective
Amoxicillin/clavulanic acid|625 mg|Tablet|Access|Anti-infective
Ampicillin|500 mg|Injection|Access|Anti-infective
Azithromycin|500 mg|Tablet|Watch|Anti-infective
Ceftriaxone|1 g|Injection|Watch|Anti-infective
Cefalexin|500 mg|Capsule|Access|Anti-infective
Cefotaxime|1 g|Injection|Watch|Anti-infective
Ciprofloxacin|500 mg|Tablet|Watch|Anti-infective
Clarithromycin|500 mg|Tablet|Watch|Anti-infective
Clindamycin|300 mg|Capsule|Access|Anti-infective
Doxycycline|100 mg|Capsule|Access|Anti-infective
Erythromycin|500 mg|Tablet|Watch|Anti-infective
Gentamicin|80 mg/2 mL|Injection|Access|Anti-infective
Meropenem|1 g|Injection|Reserve|Anti-infective
Metronidazole|500 mg|Tablet|Access|Anti-infective
Nitrofurantoin|100 mg|Capsule|Access|Anti-infective
Phenoxymethylpenicillin|500 mg|Tablet|Access|Anti-infective
Piperacillin/tazobactam|4.5 g|Injection|Watch|Anti-infective
Vancomycin|500 mg|Injection|Watch|Anti-infective
Trimethoprim/sulfamethoxazole|480 mg|Tablet|Access|Anti-infective
Levofloxacin|500 mg|Tablet|Watch|Anti-infective
Cefazolin|1 g|Injection|Watch|Anti-infective
Cefixime|400 mg|Capsule|Watch|Anti-infective
Cefuroxime|500 mg|Tablet|Watch|Anti-infective
Chloramphenicol|1 g|Injection|Access|Anti-infective
Colistin|1 million IU|Injection|Reserve|Anti-infective
Linezolid|600 mg|Tablet|Reserve|Anti-infective
Oseltamivir|75 mg|Capsule|Watch|Anti-infective
Aciclovir|400 mg|Tablet|Access|Anti-infective
Tenofovir|300 mg|Tablet|Access|Anti-infective
Lamivudine|150 mg|Tablet|Access|Anti-infective
Dolutegravir|50 mg|Tablet|Watch|Anti-infective
Efavirenz|600 mg|Tablet|Watch|Anti-infective
Ritonavir|100 mg|Tablet|Watch|Anti-infective
Artemether/lumefantrine|20/120 mg|Tablet|Access|Anti-infective
Artesunate|60 mg|Injection|Access|Anti-infective
Chloroquine|150 mg|Tablet|Access|Anti-infective
Primaquine|15 mg|Tablet|Access|Anti-infective
Albendazole|400 mg|Tablet|Access|Anti-infective
Mebendazole|100 mg|Tablet|Access|Anti-infective
Praziquantel|600 mg|Tablet|Access|Anti-infective
Ivermectin|3 mg|Tablet|Access|Anti-infective
Fluconazole|150 mg|Capsule|Access|Anti-infective
Amphotericin B|50 mg|Injection|Access|Anti-infective
Nystatin|100000 IU/mL|Oral suspension|Access|Anti-infective
Griseofulvin|500 mg|Tablet|Access|Anti-infective
Terbinafine|250 mg|Tablet|Access|Anti-infective
Insulin human soluble|100 IU/mL|Injection|Access|Endocrine & metabolic
Insulin isophane|100 IU/mL|Injection|Access|Endocrine & metabolic
Insulin glargine|100 IU/mL|Injection|Watch|Endocrine & metabolic
Metformin|850 mg|Tablet|Access|Endocrine & metabolic
Gliclazide|60 mg MR|Tablet|Access|Endocrine & metabolic
Glibenclamide|5 mg|Tablet|Access|Endocrine & metabolic
Sitagliptin|100 mg|Tablet|Watch|Endocrine & metabolic
Empagliflozin|10 mg|Tablet|Watch|Endocrine & metabolic
Levothyroxine|50 microgram|Tablet|Access|Endocrine & metabolic
Carbimazole|5 mg|Tablet|Access|Endocrine & metabolic
Hydrocortisone|100 mg|Injection|Access|Emergency & critical care
Dexamethasone|4 mg/mL|Injection|Access|Emergency & critical care
Prednisolone|5 mg|Tablet|Access|Respiratory
Budesonide|200 microgram|Inhaler|Access|Respiratory
Beclometasone|250 microgram|Inhaler|Access|Respiratory
Salbutamol|100 microgram|Inhaler|Access|Respiratory
Ipratropium|20 microgram|Inhaler|Access|Respiratory
Formoterol|12 microgram|Inhaler|Watch|Respiratory
Montelukast|10 mg|Tablet|Access|Respiratory
Aminophylline|250 mg/10 mL|Injection|Access|Respiratory
Tiotropium|18 microgram|Inhaler|Watch|Respiratory
Cetirizine|10 mg|Tablet|Access|Respiratory
Loratadine|10 mg|Tablet|Access|Respiratory
Chlorphenamine|4 mg|Tablet|Access|Emergency & critical care
Omeprazole|20 mg|Capsule|Access|Gastrointestinal
Pantoprazole|40 mg|Tablet|Access|Gastrointestinal
Famotidine|40 mg|Tablet|Access|Gastrointestinal
Hyoscine butylbromide|20 mg/mL|Injection|Access|Gastrointestinal
Loperamide|2 mg|Capsule|Access|Gastrointestinal
Oral rehydration salts|20.5 g|Sachet|Access|Gastrointestinal
Ondansetron|4 mg|Tablet|Access|Gastrointestinal
Metoclopramide|10 mg|Tablet|Access|Gastrointestinal
Lactulose|3.35 g/5 mL|Oral solution|Access|Gastrointestinal
Senna|7.5 mg|Tablet|Access|Gastrointestinal
Bisacodyl|5 mg|Tablet|Access|Gastrointestinal
Mesalazine|500 mg|Tablet|Watch|Gastrointestinal
Sulfasalazine|500 mg|Tablet|Watch|Gastrointestinal
Enalapril|10 mg|Tablet|Access|Cardiovascular
Lisinopril|10 mg|Tablet|Access|Cardiovascular
Losartan|50 mg|Tablet|Access|Cardiovascular
Valsartan|80 mg|Tablet|Access|Cardiovascular
Amlodipine|5 mg|Tablet|Access|Cardiovascular
Nifedipine|20 mg SR|Tablet|Access|Cardiovascular
Diltiazem|60 mg|Tablet|Access|Cardiovascular
Verapamil|80 mg|Tablet|Access|Cardiovascular
Bisoprolol|5 mg|Tablet|Access|Cardiovascular
Atenolol|50 mg|Tablet|Access|Cardiovascular
Metoprolol|50 mg|Tablet|Access|Cardiovascular
Carvedilol|6.25 mg|Tablet|Access|Cardiovascular
Propranolol|40 mg|Tablet|Access|Cardiovascular
Furosemide|40 mg|Tablet|Access|Cardiovascular
Hydrochlorothiazide|25 mg|Tablet|Access|Cardiovascular
Spironolactone|25 mg|Tablet|Access|Cardiovascular
Indapamide|1.5 mg SR|Tablet|Access|Cardiovascular
Digoxin|250 microgram|Tablet|Access|Cardiovascular
Amiodarone|200 mg|Tablet|Watch|Cardiovascular
Adenosine|6 mg/2 mL|Injection|Access|Emergency & critical care
Atorvastatin|20 mg|Tablet|Access|Cardiovascular
Simvastatin|20 mg|Tablet|Access|Cardiovascular
Rosuvastatin|10 mg|Tablet|Watch|Cardiovascular
Aspirin|75 mg|Tablet|Access|Cardiovascular
Clopidogrel|75 mg|Tablet|Access|Cardiovascular
Warfarin|5 mg|Tablet|Watch|Haematology
Enoxaparin|40 mg/0.4 mL|Injection|Access|Haematology
Heparin sodium|5000 IU/mL|Injection|Access|Haematology
Apixaban|5 mg|Tablet|Watch|Haematology
Tranexamic acid|500 mg|Tablet|Access|Haematology
Ferrous sulfate|200 mg|Tablet|Access|Haematology
Folic acid|5 mg|Tablet|Access|Haematology
Hydroxocobalamin|1 mg/mL|Injection|Access|Haematology
Erythropoietin|4000 IU|Injection|Watch|Haematology
Iron sucrose|100 mg/5 mL|Injection|Access|Haematology
Paracetamol|500 mg|Tablet|Access|Pain & palliative
Ibuprofen|400 mg|Tablet|Access|Pain & palliative
Diclofenac|50 mg|Tablet|Access|Pain & palliative
Naproxen|500 mg|Tablet|Access|Pain & palliative
Morphine|10 mg/mL|Injection|Access|Pain & palliative
Tramadol|50 mg|Capsule|Watch|Pain & palliative
Fentanyl|50 microgram/mL|Injection|Reserve|Pain & palliative
Codeine|30 mg|Tablet|Watch|Pain & palliative
Gabapentin|300 mg|Capsule|Watch|Neurology & mental health
Pregabalin|75 mg|Capsule|Watch|Neurology & mental health
Carbamazepine|200 mg|Tablet|Access|Neurology & mental health
Sodium valproate|500 mg|Tablet|Access|Neurology & mental health
Levetiracetam|500 mg|Tablet|Watch|Neurology & mental health
Phenytoin|100 mg|Capsule|Access|Neurology & mental health
Lamotrigine|50 mg|Tablet|Watch|Neurology & mental health
Diazepam|5 mg|Tablet|Watch|Neurology & mental health
Lorazepam|1 mg|Tablet|Watch|Neurology & mental health
Midazolam|5 mg/mL|Injection|Watch|Emergency & critical care
Haloperidol|5 mg|Tablet|Access|Neurology & mental health
Risperidone|2 mg|Tablet|Access|Neurology & mental health
Olanzapine|10 mg|Tablet|Watch|Neurology & mental health
Quetiapine|100 mg|Tablet|Watch|Neurology & mental health
Amitriptyline|25 mg|Tablet|Access|Neurology & mental health
Fluoxetine|20 mg|Capsule|Access|Neurology & mental health
Sertraline|50 mg|Tablet|Access|Neurology & mental health
Escitalopram|10 mg|Tablet|Watch|Neurology & mental health
Lithium carbonate|400 mg|Tablet|Watch|Neurology & mental health
Levodopa/carbidopa|250/25 mg|Tablet|Access|Neurology & mental health`;

function gtin13(index: number) {
  const base = `6221000${String(index + 1).padStart(5, "0")}`.slice(0, 12);
  const sum = base.split("").reduce((acc, digit, i) => acc + Number(digit) * (i % 2 === 0 ? 1 : 3), 0);
  return `${base}${(10 - (sum % 10)) % 10}`;
}

export const MEDICINES: MedicineDef[] = raw.split("\n").map((line, index) => {
  const [inn, strength, dosageForm, awaClass, essentialClass] = line.split("|");
  const manufacturer = manufacturers[(index * 7 + Math.floor(index / 12)) % manufacturers.length];
  return {
    inn,
    strength,
    dosageForm,
    awaClass: awaClass as MedicineDef["awaClass"],
    essentialClass,
    manufacturer,
    tradeName: `${inn} ${strength}`,
    gtin: gtin13(index),
  };
});
