import type { Marca, Modelo, Variante } from "./tipos";

/**
 * Catálogo inicial. Os preços são estimativas de revenda de seminovos
 * e serão editáveis pelo painel de configurações.
 */
function modelo(
  marca: Marca,
  nome: string,
  anoLancamento: number,
  variantes: [armazenamentoGb: number, precoBase: number][],
): Modelo {
  const id = `${marca}-${nome}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  return {
    id,
    marca,
    nome,
    anoLancamento,
    variantes: variantes.map(
      ([armazenamentoGb, precoBase]): Variante => ({ armazenamentoGb, precoBase }),
    ),
  };
}

export const MODELOS: Modelo[] = [
  // Apple
  modelo("Apple", "iPhone 11", 2019, [[64, 1300], [128, 1450]]),
  modelo("Apple", "iPhone 12", 2020, [[64, 1650], [128, 1850]]),
  modelo("Apple", "iPhone 12 Pro Max", 2020, [[128, 2400], [256, 2600]]),
  modelo("Apple", "iPhone 13", 2021, [[128, 2200], [256, 2450]]),
  modelo("Apple", "iPhone 13 Pro Max", 2021, [[128, 3000], [256, 3250]]),
  modelo("Apple", "iPhone 14", 2022, [[128, 2700], [256, 2950]]),
  modelo("Apple", "iPhone 14 Pro Max", 2022, [[128, 3700], [256, 4000]]),
  modelo("Apple", "iPhone 15", 2023, [[128, 3300], [256, 3650]]),
  modelo("Apple", "iPhone 15 Pro", 2023, [[128, 4000], [256, 4350]]),
  modelo("Apple", "iPhone 15 Pro Max", 2023, [[256, 4800], [512, 5300]]),
  modelo("Apple", "iPhone 16", 2024, [[128, 4100], [256, 4500]]),
  modelo("Apple", "iPhone 16 Pro", 2024, [[128, 5000], [256, 5400]]),
  modelo("Apple", "iPhone 16 Pro Max", 2024, [[256, 5900], [512, 6500]]),
  modelo("Apple", "iPhone 17", 2025, [[256, 5300], [512, 6000]]),
  modelo("Apple", "iPhone 17 Pro Max", 2025, [[256, 7500], [512, 8300]]),

  // Samsung
  modelo("Samsung", "Galaxy A15", 2023, [[128, 650]]),
  modelo("Samsung", "Galaxy A25", 2023, [[128, 850], [256, 950]]),
  modelo("Samsung", "Galaxy A35", 2024, [[128, 1100], [256, 1250]]),
  modelo("Samsung", "Galaxy A55", 2024, [[128, 1450], [256, 1600]]),
  modelo("Samsung", "Galaxy A56", 2025, [[128, 1750], [256, 1900]]),
  modelo("Samsung", "Galaxy S23", 2023, [[128, 2000], [256, 2200]]),
  modelo("Samsung", "Galaxy S23 Ultra", 2023, [[256, 3300], [512, 3600]]),
  modelo("Samsung", "Galaxy S24", 2024, [[128, 2600], [256, 2850]]),
  modelo("Samsung", "Galaxy S24 Ultra", 2024, [[256, 4300], [512, 4700]]),
  modelo("Samsung", "Galaxy S25", 2025, [[128, 3300], [256, 3600]]),
  modelo("Samsung", "Galaxy S25 Ultra", 2025, [[256, 5500], [512, 6000]]),

  // Motorola
  modelo("Motorola", "Moto G24", 2024, [[128, 500]]),
  modelo("Motorola", "Moto G54", 2023, [[256, 700]]),
  modelo("Motorola", "Moto G84", 2023, [[256, 900]]),
  modelo("Motorola", "Moto G85", 2024, [[256, 1050]]),
  modelo("Motorola", "Edge 40", 2023, [[256, 1300]]),
  modelo("Motorola", "Edge 50 Pro", 2024, [[256, 1800]]),

  // Xiaomi
  modelo("Xiaomi", "Redmi 13C", 2023, [[128, 450], [256, 550]]),
  modelo("Xiaomi", "Redmi Note 13", 2024, [[128, 750], [256, 850]]),
  modelo("Xiaomi", "Redmi Note 13 Pro", 2024, [[256, 1150]]),
  modelo("Xiaomi", "Redmi Note 14 Pro", 2025, [[256, 1500]]),
  modelo("Xiaomi", "Poco X6 Pro", 2024, [[256, 1300], [512, 1500]]),
  modelo("Xiaomi", "Xiaomi 14T", 2024, [[256, 2300], [512, 2600]]),
];

export const MARCAS: Marca[] = ["Apple", "Samsung", "Motorola", "Xiaomi"];
