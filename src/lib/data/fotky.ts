import { createStore, del, get, keys, set } from "idb-keyval";

const sklad = createStore("dennik-prac", "fotky");

export async function ulozFotku(id: string, blob: Blob): Promise<void> {
  await set(id, blob, sklad);
}

export async function nacitajFotku(id: string): Promise<Blob | undefined> {
  const hodnota = await get<Blob>(id, sklad);
  return hodnota;
}

export async function zmazFotku(id: string): Promise<void> {
  await del(id, sklad);
}

export async function zmazVsetkyFotky(): Promise<void> {
  const vsetky = await keys(sklad);
  await Promise.all(vsetky.map((kluc) => del(kluc, sklad)));
}

/** Zmenší fotku na max. 1600 px na dlhšej strane a uloží JPEG s kvalitou 0,8. */
export async function zmensiFotku(subor: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(subor);
  const dlhsia = Math.max(bitmap.width, bitmap.height);
  const pomer = dlhsia > 1600 ? 1600 / dlhsia : 1;
  const sirka = Math.max(1, Math.round(bitmap.width * pomer));
  const vyska = Math.max(1, Math.round(bitmap.height * pomer));
  const platno = document.createElement("canvas");
  platno.width = sirka;
  platno.height = vyska;
  const kontext = platno.getContext("2d");
  if (!kontext) throw new Error("Canvas nie je dostupný");
  kontext.drawImage(bitmap, 0, 0, sirka, vyska);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) => {
    platno.toBlob((vysledok) => (vysledok ? resolve(vysledok) : reject(new Error("Fotku sa nepodarilo skomprimovať"))), "image/jpeg", 0.8);
  });
  return blob;
}

export async function ulozZmensenuFotku(id: string, subor: Blob): Promise<void> {
  const jpeg = await zmensiFotku(subor);
  await ulozFotku(id, jpeg);
}

export function noveId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36)}`;
}
