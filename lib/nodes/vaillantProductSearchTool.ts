// nodes/vaillantProductTool.ts
import { tool } from "@langchain/core/tools";
import * as z from "zod";
import * as cheerio from "cheerio";

type ProductResult = {
  name: string;
  description: string;
  productUrl: string;
};

enum ProductCategories {
  HEAT_PUMPS, 
  GAS_HEATING_SYSTEMS,
  RESIDENTIAL_VENTILATION_SYSTEMS,
  PHOTOVOLTAICS,
  SOLAR_THERMAL_SYSTEMS,
  AIR_CONDITIONING_UNITS,
  CONTROL_TECHNOLOGY,
  STORAGE_SYSTEMS,
  ELECTRIC_HEATERS,
  OIL_HEATING
}

async function searchVaillantProductsRaw(slug: string, query?: string): Promise<ProductResult[]> {
  const baseUrl ="https://www.vaillant.de"
  const searchUrl = `${baseUrl}/heizung/produkte/produktgruppen/${slug}/`;

  const html = await fetch(searchUrl).then((response) => response.text());
  const $ = cheerio.load(html);
  const results: ProductResult[] = [];

  $("main #maincontent section#products .box__row .product").each((_, el) => {
    const $productTitle = $(el).find("h2").first();
    const $productAnchor = $($productTitle).parent();

    const descriptionClaim = $(el).find("h3").first().text();

    let usps = "";
    $(el).find(".product__usps li").not(".is-hidden").each((_, li) => {
      usps += `${$(li).text()}\n`
    });

    let buildingTypes = "Geeigenet für: "
    $(el).find(".product__icons .product__icon").each((_, div) => {
      buildingTypes += `${$(div).text()}, `;
    });

    results.push({
        name: $productTitle.text(),
        description: `${descriptionClaim}\n${usps}\n${buildingTypes}`,
        productUrl: `${baseUrl}${$productAnchor.attr("href")}`,
      });
  });

  if (query) {
    // Very naive filterung
    const filtered = results.filter((p) =>
      p.name.toLowerCase().includes(query.toLowerCase())
    );
    // Fallback: if filter returns zero return all results
    return filtered.length > 0 ? filtered : results;
  } else {
    return results;
  }
}

function getCategorySlug(productCategory: ProductCategories): string {
  switch (productCategory) {
    case ProductCategories.HEAT_PUMPS:
      return "waermepumpe";

    case ProductCategories.GAS_HEATING_SYSTEMS:
      return "gasheizung";

    case ProductCategories.RESIDENTIAL_VENTILATION_SYSTEMS:
      return "lueftung";

    case ProductCategories.PHOTOVOLTAICS:
      return "photovoltaik";

    case ProductCategories.SOLAR_THERMAL_SYSTEMS:
      return "solar";

    case ProductCategories.AIR_CONDITIONING_UNITS:
      return "klimagerat";

    case ProductCategories.CONTROL_TECHNOLOGY:
      return "regelung";

    case ProductCategories.STORAGE_SYSTEMS:
      return "speicher";

    case ProductCategories.ELECTRIC_HEATERS:
      return "elektro";

    case ProductCategories.OIL_HEATING:
      return "oelheizung";

    default:
      return ""; // oder undefined werfen / Fehler loggen
  }
}


// LangChain-Tool-Wrapper
export const productSearchTool = tool(
  async ({ productCategory, query }: { productCategory: number, query: string }) => {
    const slug = getCategorySlug(productCategory);
    const products = await searchVaillantProductsRaw(slug, query);

    if (products.length === 0) {
      return `No Vaillant products found for query: "${query}".`;
    }

    const lines = products.map((p, idx) => {
      return [
        `#${idx + 1}: ${p.name}`,
        p.description ? `Beschreibung: ${p.description}` : null,
        `URL: ${p.productUrl}`,
      ]
        .filter(Boolean)
        .join("\n");
    });

    return `Vaillant product search results for "${query}":\n\n${lines.join(
      "\n\n"
    )}`;
  },
  {
    name: "vaillant_product_search",
    description:
      "Searches the Vaillant website for products matching the user's query and returns product names, short descriptions, and URLs.",
    schema: z.object({
      productCategory: z
        .nativeEnum(ProductCategories)
        .describe("The product category to search for on the Vaillant website."),
      query: z
        .string()
        .optional()
        .describe("The product name to search for on the Vaillant website NOT a category."),
    }),
  }
);
