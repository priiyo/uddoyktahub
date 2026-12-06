/**
 * Cover photos. All from Unsplash under the free Unsplash Licence (no Unsplash+ images).
 * Photos are scene / product covers only. They never depict the fictional demo personas.
 * If a photo fails to load, <Cover> falls back to the generated pattern art.
 */
export type Photo = { id: string; alt: string; by: string };

const P = (id: string, alt: string, by: string): Photo => ({ id, alt, by });

// Every id below was checked against its Unsplash photo page (alt text, description, location, licence) on 06 Dec 2026.
export const PHOTOS = {
  fabricSeller: P("1646578486121-67aed93c4f4e", "Woman sitting in front of a display of colourful fabrics", "atarin michaeli"),
  shopkeeper: P("1641048174454-5c48dc0baafc", "Man sitting at a table in front of his shop", "Tarikul Raana"),
  phoneLaptop: P("1633250391894-397930e3f5f2", "Person holding a phone in front of a laptop, Dhaka", "Fahim Muntashir"),
  designer: P("1572044162444-ad60f128bdea", "Graphic designer working on a laptop with colour charts and markers", "Theme Photos"),
  packaging: P("1585221330389-24fb30535ec7", "Branded pink and white product box", "Packhelp"),
  handSewing: P("1568288796918-03e7d93306bd", "Hands embroidering white fabric with needle and thread", "Elio Santos"),
  embroidery: P("1599589915468-b4c71ed62543", "Hand-embroidered floral textile", "Benjamin White"),
  socialPhone: P("1724862936518-ae7fcfc052c1", "Phone showing social media apps", "Berke Citak"),
  webDesk: P("1519408469771-2586093c3f14", "Laptop and desktop computer on a work desk", "Nikita Kachanovsky"),
  calculator: P("1626266061368-46a8f578ddd6", "Hand using a calculator at a desk", "Towfiqu barbhuiya"),
  taxPapers: P("1709534486708-fb8f94150d0a", "Calculator app on a phone over financial report papers", "Jakub Żerdzicki"),
  studio: P("1545242640-7c9e9cc07d23", "Small photo studio with camera, light and stool", "Unsplash"),
  writing: P("1615914143778-1a1a6e50c5dd", "Person writing in a notebook at a desk", "Vadim Bozhko"),
  mangoes: P("1776883776296-c9f0cb8a92f2", "Basket of ripe mangoes at a market", "Ima Enoch"),
  baskets: P("1607710577593-5c806a0dc7b9", "Man carrying woven baskets on a shoulder pole", "Ehteshamul Haque Adit"),
  marketing: P("1726066012749-f81bf4422d4e", "Business owner checking a social media profile on a phone, laptop behind", "SumUp"),
  weaver: P("1638722661753-9b3ab8b4252b", "Weaver working at a handloom", "Kishore V"),
  phoneRepair: P("1550041473-d296a3a8a18a", "Technician repairing a smartphone", "Clint Bustrillos"),
  template: P("1558655146-d09347e92766", "Monitor showing a design template layout", "Balázs Kétyi"),
  studentLaptop: P("1638202677704-b74690bb8fa9", "Student working on a laptop at North South University, Dhaka", "Fahim Muntashir"),
  appsPhone: P("1603145733146-ae562a55031e", "Smartphone showing social media apps beside a coffee", "Nathan Dumlao"),
  takaNotes: P("1769311482669-7124a4bc9293", "Bangla notes and taka on a table", "Robiul Islam"),
  sketch: P("1611532736597-de2d4265fba3", "Tablet with a logo sketch, stylus and notebook", "Kelly Sikkema"),
  rice: P("1558289282-647de9fdf608", "Farmer planting rice seedlings", "Ashraful Haque Akash"),
  freelancer: P("1730458001105-2c363a8c9c6e", "Young man working on a laptop in his office, Sylhet", "syful islam"),
  garment: P("1770196035129-0a0affd4a519", "Garment worker at a machine, Savar", "Shanjir H"),
  paperCraft: P("1767330855651-238523c49601", "Young people making decorations together, Dhaka", "Samiul Haque Bhuyan"),
  sewingClass: P("1616674202799-054e7c831378", "Women learning on sewing machines", "Unsplash"),
  campus: P("1746527053732-f79b470bd8c0", "Arched hallway of a campus building, Saidpur", "Rakib Ahmed"),
  classroom: P("1709290749293-c6152a187b14", "Teacher with a class of students", "CIMT Hooghly"),
  tailor: P("1791962831671-c869576205f0", "Tailor cutting fabric in a workshop", "atelierbyvineeth"),
  teaStall: P("1665891118442-7857f0158b39", "Small tea stall, Lakshmipur", "Abdullah AL IMRAN"),
  market: P("1766859786343-776164be0b60", "Market street with shops, Dinajpur", "Fareed Akhyear Chowdhury"),
  spinning: P("1762943107490-3f6fdfb079c0", "Woman spinning thread on a wooden wheel, Dhaka", "Michael Gluzman"),
  potter: P("1756201409582-e0abcd78a12b", "Potter shaping clay in a workshop", "Amrit Das"),
  bdOffice: P("1716703742424-16bbc0d1fad3", "Two young women working together in a Dhaka office", "Musemind"),
  onlineSeller: P("1770013413878-2530e2c3d82b", "Young business owner checking an order on her phone beside boxes and a laptop", "Rifki Kurniawan"),
  laptopGirl: P("1675664534136-51375fb40129", "Young woman working on a laptop", "Sanket Mishra"),
  workshop: P("1576485436509-a7d286952b65", "Skills workshop in a co-working space", "Smartworks Coworking"),
  meeting: P("1577962917302-cd874c4e31d2", "Team meeting in a co-working space", "Smartworks Coworking"),
  pairLaptop: P("1659356874404-934e567df530", "Two colleagues looking at a laptop", "Fotos"),
  meetingRoom: P("1716703432136-eb99e503a16c", "Meeting room in a Dhaka office", "Musemind"),
  studentsLaptop: P("1758270705290-62b6294dd044", "Students gathered around a laptop in a lecture hall", "Vitaly Gariev"),
  phoneOnDesk: P("1738640680088-7893beb0886b", "Smartphone on a desk, ready for a mobile payment", "Saradasish Pradhan"),
  reportCharts: P("1763038311036-6d18805537e5", "Woman reviewing charts and graphs on a laptop", "Apex Virtual Education"),
  analytics: P("1551288049-bebda4e38f71", "Analytics dashboard on a laptop screen", "Luke Chesser"),
} as const;

export type PhotoKey = keyof typeof PHOTOS;

const BY_ENTITY: Record<string, PhotoKey> = {
  // listings
  l_logo: "designer", l_pack: "packaging", l_kantha: "handSewing", l_kantha_corp: "embroidery", l_fb: "socialPhone", l_web: "webDesk",
  l_books: "calculator", l_vat: "taxPapers", l_photo: "studio", l_write: "writing", l_mango: "mangoes", l_cane: "baskets",
  l_mkt_train: "marketing", l_saree: "weaver", l_repair: "phoneRepair", l_template: "template",
  // courses
  c_found: "studentLaptop", c_digital: "appsPhone", c_finance: "takaNotes", c_brand: "sketch", c_agri: "rice", c_freelance: "freelancer", c_export: "garment",
  // programmes
  p_youth26: "studentsLaptop", p_women: "sewingClass", p_campus: "campus",
};

export function photoUrl(p: Photo, w = 800) {
  return `https://images.unsplash.com/photo-${p.id}?auto=format&fit=crop&w=${w}&q=70`;
}

export function photoFor(entityId?: string): Photo | undefined {
  if (!entityId) return undefined;
  const k = BY_ENTITY[entityId];
  return k ? PHOTOS[k] : undefined;
}
