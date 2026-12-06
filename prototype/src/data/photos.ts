/**
 * Cover photos. All from Unsplash under the free Unsplash Licence (no Unsplash+ images).
 * Photos are scene / product covers only. They never depict the fictional demo personas.
 * If a photo fails to load, <Cover> falls back to the generated pattern art.
 */
export type Photo = { id: string; alt: string; by: string };

const P = (id: string, alt: string, by: string): Photo => ({ id, alt, by });

export const PHOTOS = {
  sariPlant: P("1625012932492-2c2dc979940e", "Woman in a red and yellow sari holding a plant", "Prio Islam"),
  sariRed: P("1727934403995-90cd67a658ed", "Woman in a red and black sari", "Rejaul Karim"),
  sariYellow: P("1727934404036-58e5b557288e", "Woman in a yellow sari holding flowers", "Rejaul Karim"),
  basket: P("1607710577593-5c806a0dc7b9", "Man holding a woven cane basket", "Ehteshamul Haque Adit"),
  rice: P("1558289282-647de9fdf608", "Farmer planting rice seedlings", "Ashraful Haque Akash"),
  leaves: P("1607892408220-c80c0f8651d0", "Woman carrying a basket of leaves", "sanjoy saha"),
  plough: P("1647771733859-d07c37a08940", "Ploughing a field with oxen", "Md. Mehedi Hasan"),
  field: P("1577624060070-ca1afe89ddad", "People working in a green field", "manzur alam"),
  sunset: P("1679029524057-7065d479da5c", "Rice field at sunset", "Sabbir Hossen"),
  street: P("1583429891508-015ef9cd958e", "Busy street scene", "Niloy Biswas"),
  weaving: P("1719154717733-d37860cdee24", "Woman weaving on a loom", "Akshat Jhingran"),
  handcraft: P("1719154717749-0d05f61a0588", "Woman working on hand-made textile art", "Akshat Jhingran"),
  loom: P("1640292343595-889db1c8262e", "Man working at a weaving loom", "Akhil Pawar"),
  chest: P("1601009912073-b689fea5a1bb", "Carved wooden chest", "Unsplash"),
  sewing: P("1693305966408-dd1b55b1e117", "Room of sewing machines", "Unsplash"),
  classroom: P("1709290749293-c6152a187b14", "Classroom with learners", "CIMT Hooghly"),
  twoWomen: P("1616674202799-054e7c831378", "Two women sitting together and talking", "Unsplash"),
  teacher: P("1758270705031-ebd46917a454", "Trainer working with a small group", "Vitaly Gariev"),
  chalkboard: P("1758873268238-0b93e41fdcf5", "Woman explaining at a chalkboard", "Unsplash"),
  studio: P("1545242640-7c9e9cc07d23", "Camera set up in a small photo studio", "Unsplash"),
  bottleBox: P("1697301439930-2405c5347e1f", "Product bottle next to its packaging box", "Unsplash"),
  phone: P("1697301439922-4e686fbb302f", "Phone and watch on a table", "Unsplash"),
  desk: P("1638722661753-9b3ab8b4252b", "Man designing at a computer", "Kishore V"),
  macbook: P("1553877522-43269d4ea984", "Man working on a laptop", "Unsplash"),
  laptop: P("1565728744382-61accd4aa148", "Laptop on a desk", "Unsplash"),
  meeting: P("1600880292203-757bb62b4baf", "Two people in a meeting", "Unsplash"),
  shop: P("1556740758-90de374c12ad", "Two women at a small business counter", "Unsplash"),
  books: P("1627296345489-faf81a8f15ae", "Stack of books", "Unsplash"),
  food: P("1610514000782-b205b70fbe71", "Plate of rice and curry", "Rashedul Islam Hridoy"),
} as const;

export type PhotoKey = keyof typeof PHOTOS;

const BY_ENTITY: Record<string, PhotoKey> = {
  // listings
  l_logo: "desk", l_pack: "bottleBox", l_kantha: "handcraft", l_kantha_corp: "chest", l_fb: "macbook", l_web: "laptop",
  l_books: "shop", l_vat: "meeting", l_photo: "studio", l_write: "books", l_mango: "leaves", l_cane: "basket",
  l_mkt_train: "chalkboard", l_saree: "loom", l_repair: "phone", l_template: "laptop",
  // courses
  c_found: "teacher", c_digital: "macbook", c_finance: "shop", c_brand: "bottleBox", c_agri: "rice", c_freelance: "desk", c_export: "weaving",
  // programmes
  p_youth26: "field", p_women: "twoWomen", p_campus: "classroom",
};

export function photoUrl(p: Photo, w = 800) {
  return `https://images.unsplash.com/photo-${p.id}?auto=format&fit=crop&w=${w}&q=70`;
}

export function photoFor(entityId?: string): Photo | undefined {
  if (!entityId) return undefined;
  const k = BY_ENTITY[entityId];
  return k ? PHOTOS[k] : undefined;
}
