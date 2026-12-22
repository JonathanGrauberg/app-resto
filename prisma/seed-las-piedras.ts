/**
 * Local para la demo con Las Piedras Bar (Paraná, Entre Ríos): su carta tal cual la muestran,
 * para presentarles Yatay con sus propios productos. Sin ventas cargadas. Las fotos las cargan después.
 *
 * - Pizzas chicas/grandes y hamburguesas simple/doble: se elige al pedir (opción con recargo).
 * - Sin precio en la carta (Heim artesanal, cervezas importadas): no se cargan; se agregan cuando tengan precio.
 *
 * Idempotente: borra y vuelve a crear SOLO el local `las-piedras`.
 * Las claves se generan al correrlo y se guardan en `.env.demo-las-piedras` (gitignored).
 *
 *   npx tsx --conditions=react-server prisma/seed-las-piedras.ts
 */
import "dotenv/config";
import { randomBytes, randomInt } from "node:crypto";
import { writeFileSync } from "node:fs";
import bcrypt from "bcryptjs";
import type { Allergen, PrepStation } from "../src/generated/prisma/enums";
import { db } from "../src/lib/db";
import { regionSettingsFor } from "../src/lib/region";

const SLUG = "las-piedras";
const NAME = "Las Piedras";
const OWNER_EMAIL = "demo@laspiedras-demo.test";
const STAFF_USERNAME = "personal.laspiedras";
const qr = () => randomBytes(12).toString("base64url");
const $ = (pesos: number) => pesos * 100;

/** Grupos de opciones compartidos (por nombre, ver GROUPS). `grande` = recargo de la pizza grande. */
type P = { name: string; price: number; description?: string; allergens?: Allergen[]; tags?: string[]; groups?: string[]; grande?: number };
type Cat = { category: string; station: PrepStation; products: P[] };

const G: Allergen[] = ["GLUTEN"];
const GM: Allergen[] = ["GLUTEN", "MILK"];
const GME: Allergen[] = ["GLUTEN", "MILK", "EGGS"];
const BURGER = "Viene con papas.";

const MENU: Cat[] = [
  {
    category: "Hamburguesas",
    station: "KITCHEN",
    products: [
      { name: "Nº 1", price: 18200, description: `Hamburguesa casera, pasta de roquefort, nueces, oliva, repollo, rúcula y mayonesa. ${BURGER}`, allergens: [...GME, "NUTS"], groups: ["Simple o doble"] },
      { name: "Nº 2", price: 18200, description: `Hamburguesa casera, cheddar, aros de cebolla, bacon, tomate, pepinillos y alioli. ${BURGER}`, allergens: GME, groups: ["Simple o doble"] },
      { name: "Nº 3", price: 18200, description: `Hamburguesa casera, muzzarella, repollo morado, salsa criolla, barbacoa y mostaza. ${BURGER}`, allergens: [...GM, "MUSTARD"] },
      { name: "Nº 4", price: 18200, description: `Hamburguesa casera, muzzarella, cebolla caramelizada, morrón asado y lechuga. ${BURGER}`, allergens: GM },
      {
        name: "Nº 5 Vegetariana",
        price: 18200,
        description: `Hamburguesa de acelga y lentejas o de calabaza y garbanzos, muzzarella, repollo, tomates y pepinillos. ${BURGER}`,
        allergens: GM,
        tags: ["vegetariana"],
        groups: ["Medallón vegetariano"],
      },
    ],
  },
  {
    category: "Papas",
    station: "KITCHEN",
    products: [
      { name: "Papas fritas", price: 13300 },
      { name: "Papas cheddar con panceta", price: 16600, allergens: ["MILK"] },
      { name: "Papas con alioli y pimienta negra", price: 15400, allergens: ["EGGS"] },
      { name: "Papas con queso crema, roquefort y cebolla", price: 16600, allergens: ["MILK"] },
      { name: "Papas Las Piedras", price: 17500, description: "Cebolla caramelizada, cheddar, panceta y ciboulette.", allergens: ["MILK"] },
      { name: "Cazuela milanesa", price: 18000, allergens: GME },
      { name: "Nachos con cheddar y guacamole", price: 13000, allergens: ["MILK"] },
      { name: "Fingers de pollo", price: 16600, description: "8 unidades con salsas.", allergens: GME },
    ],
  },
  {
    category: "Pizzas",
    station: "KITCHEN",
    products: [
      { name: "Muzzarella", price: 13500, grande: 21900, description: "Muzzarella, salsa de tomate, orégano y aceitunas.", allergens: GM },
      { name: "Especial", price: 13900, grande: 23400, description: "Muzzarella, salsa de tomate, jamón, huevo, orégano y aceitunas.", allergens: GME },
      { name: "Rúcula", price: 14600, grande: 25400, description: "Muzzarella, salsa de tomate, rúcula, jamón crudo, queso sardo y semillas.", allergens: [...GM, "SESAME"] },
      { name: "Calabresa", price: 14600, grande: 25400, description: "Salsa, muzzarella, salame y ají molido.", allergens: GM },
      { name: "Genovesa", price: 15800, grande: 25700, description: "Muzzarella, salsa de tomate, crema roquefort, panceta y cebolla caramelizada.", allergens: GM },
      { name: "Cuatro quesos", price: 14400, grande: 23600, description: "Muzzarella, holanda, sardo y roquefort.", allergens: GM },
      { name: "Capri", price: 16200, grande: 27600, description: "Muzzarella, salsa de tomate, jamón crudo, tomate cherry y albahaca.", allergens: GM },
      { name: "Carbonara", price: 16200, grande: 27600, description: "Muzzarella, salsa de tomate, panceta crocante, tomate cherry, albahaca y huevos fritos.", allergens: GME },
      { name: "Fugazzeta rellena", price: 20700, description: "Queso, cebolla y orégano.", allergens: GM },
    ],
  },
  {
    category: "Sándwiches",
    station: "KITCHEN",
    products: [
      { name: "The Chicken", price: 18700, description: "Pechuga de pollo gratinada con oliva, pimienta y limón. Lechuga, tomate cherry y salsa de la casa, con papas españolas crocantes.", allergens: GM },
      { name: "Bondiola", price: 19300, description: "Bondiola desmenuzada, salteada con cebolla y morrón, mayonesa casera, lechuga, huevo duro y papas fritas.", allergens: GME },
      { name: "Milanesa", price: 19300, description: "Milanesa de carne o pollo, lechuga, tomate, jamón, queso, panceta, huevo frito, salsa Las Piedras y papas fritas.", allergens: GME, groups: ["Carne o pollo"] },
      { name: "Lomito", price: 23100, description: "Lomo, provoleta, tomate y salsa criolla con papas fritas.", allergens: GM },
      { name: "Tostadito", price: 15800, description: "Tostado de jamón y queso con papas fritas.", allergens: GM },
    ],
  },
  {
    category: "Picadas",
    station: "KITCHEN",
    products: [
      {
        name: "Tabla",
        price: 43200,
        description:
          "Jamón cocido, jamón crudo, salame milán, bondiola, lomito ahumado, queso tybo, queso holanda, salsa untable de roquefort, salchichas a la barbacoa, aceitunas, milanesa de carne y pollo, leberwurst y papas fritas.",
        allergens: GME,
      },
      {
        name: "Tabla de rebozados",
        price: 46800,
        description: "Croquetas de verdura, medallones de muzza, bastones de pollo y cheddar, aros de cebolla, salchichas rebozadas, milanesa de carne y pollo, salsas y papas fritas.",
        allergens: GME,
      },
    ],
  },
  {
    category: "Empanadas y ensaladas",
    station: "KITCHEN",
    products: [
      { name: "Empanada de carne cortada a cuchillo", price: 4300, description: "Fritas.", allergens: G },
      { name: "Ensalada César", price: 12400, description: "Hojas verdes, tomates cherry, pollo, queso parmesano, croutones y salsa césar.", allergens: GME },
    ],
  },
  {
    category: "Sin TACC",
    station: "KITCHEN",
    products: [
      { name: "Empanadas al disco (x2)", price: 8900, description: "Pollo o carne.", tags: ["sin TACC"], groups: ["Carne o pollo"] },
      { name: "Sándwich", price: 18900, description: "Pollo o carne.", tags: ["sin TACC"], groups: ["Carne o pollo"] },
      { name: "Tarta", price: 18900, description: "Champiñón, pollo o verduras.", tags: ["sin TACC"], groups: ["Relleno de la tarta"] },
    ],
  },
  {
    category: "Tragos clásicos",
    station: "BAR",
    products: [
      { name: "Negroni", price: 10500, description: "Gin Bombay, Campari, Carpano Rosso." },
      { name: "Penicillin", price: 10500, description: "Johnnie Walker Red Label, almíbar de jengibre, jugo de limón, perfume de whisky ahumado." },
      { name: "Martini", price: 9500, description: "Gin Beefeater, vermouth dry, aceituna." },
      { name: "Espresso Martini", price: 9500, description: "Vodka Sernova, café expreso, almíbar." },
      { name: "Amaretto Sour", price: 10500, description: "Whisky americano, licor amaretto, jugo de limón, almíbar, albúmina.", allergens: ["EGGS"] },
    ],
  },
  {
    category: "Tragos frescos",
    station: "BAR",
    products: [
      { name: "Fernet Branca", price: 8000, description: "Con Coca-Cola." },
      { name: "Mojito", price: 7800, description: "Ron, angostura, jugo de limón, almíbar, menta, soda." },
      { name: "Jamming", price: 7400, description: "Malibu, licor de cassis, jugo de manzana, kiwi, pimienta." },
      { name: "Cynar Julep", price: 7100, description: "Cynar, jugo de pomelo, jugo de limón, almíbar, menta." },
      { name: "Gin tonic", price: 7400, description: "Gin Spirito Blu, agua tónica, fruta a elección." },
      { name: "Raspiroska", price: 7600, description: "Vodka Sernova Wild Berries, jugo de limón, jugo de arándanos, almíbar." },
      { name: "Aperol Spritz", price: 7800, description: "Aperol, champagne, soda, rodaja de naranja." },
      { name: "Stacy Malibu", price: 7600, description: "Malibu, jugo de limón, almíbar, jugo de arándanos." },
      { name: "Caipirinha", price: 7400, description: "Cachaça, limón, almíbar." },
      { name: "Tío Lolu", price: 12000, description: "Jägermeister, licor de cassis, jugo de manzana, jugo de arándanos, maracuyá." },
      { name: "Malibu Pasión", price: 8400, description: "Malibu, jugo de limón, almíbar, maracuyá, albúmina.", allergens: ["EGGS"] },
      { name: "Caipiroska", price: 7400, description: "Vodka Sernova, limón, almíbar." },
    ],
  },
  {
    category: "Tiki cocktails",
    station: "BAR",
    products: [
      { name: "Tiki Torch", price: 7800, description: "Fireball, Malibu, jugo de ananá, jugo de limón, jugo de naranja, almíbar, granadina." },
      { name: "Paraíso Punch", price: 7600, description: "Ron Havana Añejo Especial, ron Bacardi Carta Blanca, jugo de ananá, jugo de naranja, granadina, almíbar, angostura." },
      { name: "Falso Dios", price: 7800, description: "Whisky escocés, cognac, Carpano Rosso, jugo de naranja, jalea de arándanos." },
      { name: "Tiki Storm", price: 7600, description: "Ron añejo, Malibu, jugo de limón, jugo de ananá, almíbar de canela, mascabo y vainilla." },
    ],
  },
  {
    category: "Vermutería",
    station: "BAR",
    products: [
      { name: "Un vermucito", price: 10500, description: "Antica Formula, piel de naranja (opcional soda)." },
      { name: "Carpano Cup", price: 7100, description: "Carpano Rosso, gin Spirito Blu, gaseosa lima limón, pepino." },
      { name: "Tinto de verano", price: 7800, description: "Vino malbec, Carpano Rosso, gaseosa lima limón." },
      { name: "Americano", price: 6700, description: "Campari, Carpano Rosso, soda, naranja." },
      { name: "Copa vermut Carpano", price: 6000, description: "Carpano Rosso, soda y rodaja de naranja." },
    ],
  },
  {
    category: "Cremosos",
    station: "BAR",
    products: [
      { name: "Irish Amaretti", price: 8600, description: "Baileys, amaretto, crema de leche, canela.", allergens: ["MILK"] },
      { name: "Safari", price: 8600, description: "Amarula, Frangelico, crema de leche, naranja, romero.", allergens: ["MILK", "NUTS"] },
      { name: "Springbok shot", price: 6800, description: "Amarula, licor de menta.", allergens: ["MILK"] },
      { name: "Piña colada Malibu", price: 7800, description: "Ron, Malibu, ananá, crema de leche.", allergens: ["MILK"] },
    ],
  },
  {
    category: "Cervezas",
    station: "BAR",
    products: [
      { name: "Stella Artois 975 cc", price: 11300, allergens: G },
      { name: "Patagonia 473 cc", price: 6100, description: "Consultá las variedades.", allergens: G },
      { name: "Corona 330 cc", price: 6100, allergens: G },
    ],
  },
  {
    category: "Vinos y espumantes",
    station: "BAR",
    products: [
      { name: "Fabre Montmayou Reserva Malbec", price: 18200, allergens: ["SULPHITES"] },
      { name: "Fabre Montmayou Reserva Chardonnay", price: 18200, allergens: ["SULPHITES"] },
      { name: "HJ Fabre Malbec Rosé", price: 18200, allergens: ["SULPHITES"] },
      { name: "Salentein Extra Brut", price: 22100, allergens: ["SULPHITES"] },
      { name: "Vino en copa", price: 5800, allergens: ["SULPHITES"] },
    ],
  },
  {
    category: "Refrescos",
    station: "BAR",
    products: [
      { name: "Gaseosa 500 cc", price: 5800 },
      { name: "Agua sin gas 500 cc", price: 5800 },
      { name: "Jugo exprimido", price: 5600 },
      { name: "Jarra de limonada", price: 11200, description: "Jugo de limón, agua, almíbar, menta, jengibre." },
      { name: "Vaso de limonada", price: 5800 },
      { name: "Red Bull", price: 6800 },
    ],
  },
];

/** Opciones compartidas: [nombre, opciones con recargo en pesos]. Siempre se elige una. */
const GROUPS: Record<string, [string, number][]> = {
  "Simple o doble": [
    ["Simple", 0],
    ["Doble", 1100],
  ],
  "Medallón vegetariano": [
    ["Acelga y lentejas", 0],
    ["Calabaza y garbanzos", 0],
  ],
  "Carne o pollo": [
    ["Carne", 0],
    ["Pollo", 0],
  ],
  "Relleno de la tarta": [
    ["Champiñón", 0],
    ["Pollo", 0],
    ["Verduras", 0],
  ],
};

/** Salones y mesas de Las Piedras (también lo usa el script que rehace solo las mesas). */
export async function createLayout(tenantId: string) {
  let n = 0;
  const table = (areaId: string, t: { seats: number; shape: "SQUARE" | "ROUND" | "RECT"; posX: number; posY: number; width: number }) =>
    db.table.create({ data: { tenantId, areaId, number: String(++n), maxGuests: t.seats, height: 2, qrToken: qr(), ...t } });

  const adentro = await db.area.create({ data: { tenantId, name: "Adentro", width: 20, height: 10, sortOrder: 1 } });
  const afuera = await db.area.create({ data: { tenantId, name: "Afuera (calle y vereda)", width: 32, height: 10, sortOrder: 0 } });
  const entrada = await db.area.create({ data: { tenantId, name: "Entrada", width: 14, height: 5, sortOrder: 2 } });

  // Adentro: 8 de 4, en dos filas.
  for (let i = 0; i < 8; i++) await table(adentro.id, { seats: 4, shape: "SQUARE", posX: 1 + (i % 4) * 5, posY: i < 4 ? 1 : 6, width: 2 });

  // Afuera: 3 filas de "grande grande grande chica grande grande grande chica" (18 de 6 + 6 de 2).
  for (let row = 0; row < 3; row++) {
    let x = 1;
    for (const big of [true, true, true, false, true, true, true, false]) {
      await table(afuera.id, big ? { seats: 6, shape: "RECT", posX: x, posY: 1 + row * 3, width: 3 } : { seats: 2, shape: "ROUND", posX: x, posY: 1 + row * 3, width: 2 });
      x += big ? 4 : 3;
    }
  }

  // Entrada: 4 de 2.
  for (let i = 0; i < 4; i++) await table(entrada.id, { seats: 2, shape: "ROUND", posX: 1 + i * 3, posY: 2, width: 2 });
}

async function main() {
  // 1) Borrar el local anterior (solo este y sus usuarios).
  const old = await db.tenant.findUnique({ where: { slug: SLUG }, include: { memberships: true } });
  if (old) {
    const userIds = old.memberships.map((m) => m.userId);
    await db.tenant.delete({ where: { id: old.id } });
    await db.authSession.deleteMany({ where: { userId: { in: userIds } } });
    await db.user.deleteMany({ where: { id: { in: userIds }, memberships: { none: {} } } });
  }

  // 2) Local en Argentina, carta oscura, cocina y barra separadas. Plan Pro con 3 meses gratis (incluye Chamu).
  const staffPassword = `Piedras${randomInt(1000, 10000)}`;
  const trialEnds = new Date();
  trialEnds.setMonth(trialEnds.getMonth() + 3);
  const tenant = await db.tenant.create({
    data: {
      slug: SLUG,
      name: NAME,
      settings: {
        create: {
          ...regionSettingsFor("AR"),
          tagline: "Bar",
          description: "Bar en Paraná: hamburguesas, pizzas, picadas, tragos de autor, vermutería y cervezas.",
          address: "Paraná, Entre Ríos",
          menuTheme: "DARK",
          prepMode: "SEPARATE",
          staffUsername: STAFF_USERNAME,
          staffPasswordHash: await bcrypt.hash(staffPassword, 10),
        },
      },
      modules: { create: (["CARTA_QR", "PEDIDOS", "KDS", "CAJA", "RESERVAS", "BI", "COMPRAS", "MURO"] as const).map((module) => ({ module })) },
      subscription: { create: { planId: "completo", currency: "ARS", trialEndsAt: trialEnds, notes: "Demo para Las Piedras Bar: 3 meses gratis si les gusta." } },
    },
  });
  const tenantId = tenant.id;

  // 3) Personal de ejemplo: dueño con email; el resto entra con la cuenta del personal + su PIN.
  const ownerPassword = randomBytes(9).toString("base64url");
  const pins = new Set<string>();
  const newPin = () => {
    let p: string;
    do p = String(randomInt(1000, 10000));
    while (pins.has(p));
    pins.add(p);
    return p;
  };
  const staff = [
    { name: "Las Piedras (dueño)", role: "OWNER", extra: [] as string[], email: OWNER_EMAIL },
    { name: "Caja", role: "CAJA", extra: ["MOZO"] },
    { name: "Mozo 1", role: "MOZO", extra: [] },
    { name: "Mozo 2", role: "MOZO", extra: [] },
    { name: "Barra", role: "BAR", extra: [] },
    { name: "Cocina", role: "COCINA", extra: [] },
  ];
  const ownerHash = await bcrypt.hash(ownerPassword, 10);
  const credentials: string[] = [`Cuenta del personal (compus y tablets): ${STAFF_USERNAME} / ${staffPassword}`];
  for (const s of staff) {
    const pin = newPin();
    await db.user.create({
      data: {
        name: s.name,
        email: s.email ?? null,
        passwordHash: s.email ? ownerHash : null,
        memberships: { create: { tenantId, role: s.role as never, extraRoles: s.extra as never, pinHash: await bcrypt.hash(pin, 10) } },
      },
    });
    credentials.push(s.email ? `${s.name}: ${s.email} / ${ownerPassword} · PIN ${pin}` : `${s.name} (${[s.role, ...s.extra].join(" + ")}): PIN ${pin}`);
  }

  // 4) Mesas como las tienen: afuera (calle y vereda) 18 de hasta 6 con 6 de 2 intercaladas,
  //    adentro 8 y en la entrada 4 de 2. Números corridos: adentro 1-8, afuera 9-32, entrada 33-36.
  await createLayout(tenantId);

  // 5) Opciones compartidas y, para cada pizza, su "Tamaño" (chica o grande con su recargo).
  const groupIds = new Map<string, string>();
  for (const [name, options] of Object.entries(GROUPS)) {
    const g = await db.modifierGroup.create({
      data: { tenantId, name, minSelect: 1, maxSelect: 1, options: { create: options.map(([n, extra], sortOrder) => ({ name: n, extraPriceCents: $(extra), sortOrder })) } },
    });
    groupIds.set(name, g.id);
  }

  let count = 0;
  for (const [ci, c] of MENU.entries()) {
    const cat = await db.category.create({ data: { tenantId, name: c.category, sortOrder: ci } });
    for (const [pi, p] of c.products.entries()) {
      const links = (p.groups ?? []).map((name, sortOrder) => ({ groupId: groupIds.get(name)!, sortOrder }));
      if (p.grande) {
        const size = await db.modifierGroup.create({
          data: {
            tenantId,
            name: `Tamaño ${p.name}`,
            minSelect: 1,
            maxSelect: 1,
            options: {
              create: [
                { name: "Chica", extraPriceCents: 0, sortOrder: 0 },
                { name: "Grande", extraPriceCents: $(p.grande - p.price), sortOrder: 1 },
              ],
            },
          },
        });
        links.push({ groupId: size.id, sortOrder: links.length });
      }
      await db.product.create({
        data: {
          tenantId,
          categoryId: cat.id,
          name: p.name,
          description: p.description ?? null,
          priceCents: $(p.price),
          station: c.station,
          allergens: p.allergens ?? [],
          tags: p.tags ?? [],
          sortOrder: pi,
          ...(links.length ? { modifierGroups: { create: links } } : {}),
        },
      });
      count++;
    }
  }

  writeFileSync(
    ".env.demo-las-piedras",
    [
      `# Demo "${tenant.name}" — generado ${new Date().toISOString()}. NO subir (gitignored).`,
      `# Carta: /${SLUG} · Panel: /login`,
      ...credentials.map((c) => `# ${c}`),
      "",
    ].join("\n"),
  );
  console.log(`✔ Local listo: /${SLUG} · ${MENU.length} categorías · ${count} productos`);
  console.log("  Claves en .env.demo-las-piedras");
}

if (process.argv[1]?.includes("seed-las-piedras")) main().finally(() => db.$disconnect());
