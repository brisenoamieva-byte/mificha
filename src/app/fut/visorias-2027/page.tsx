import type { Metadata } from "next";
import { Visoria2027Landing } from "@/components/marketing/visoria-2027-landing";
import {
  VISORIA_2027,
  VISORIA_2027_PATH,
  VISORIA_2027_POSTER,
  visoria2027PublicUrl,
} from "@/lib/visoria-2027";

const title = `${VISORIA_2027.title} · ${VISORIA_2027.datesLabel}`;
const description =
  "Visorías GPH–CRACKS 2027 en Querétaro (29 y 30 de abril y 1 de mayo). Registro anticipado en línea: folio MiFicha y confirmación por WhatsApp.";

export const metadata: Metadata = {
  title: `${title} | MiFicha`,
  description,
  openGraph: {
    title: `${title} | MiFicha`,
    description,
    url: visoria2027PublicUrl(),
    type: "website",
    siteName: "MiFicha",
    locale: "es_MX",
    images: [
      {
        url: VISORIA_2027_POSTER,
        width: 1080,
        height: 1080,
        alt: "Cartel Visorías GPH–CRACKS 2027",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} | MiFicha`,
    description,
    images: [VISORIA_2027_POSTER],
  },
  alternates: {
    canonical: VISORIA_2027_PATH,
  },
};

export default function Visoria2027Page() {
  return <Visoria2027Landing />;
}
