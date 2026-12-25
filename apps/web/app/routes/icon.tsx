import { AppIconPicker } from "~/components/AppIconPicker";
import { siteOrigin } from "~/lib/config.server";
import { siteShareImage } from "~/lib/share-image";
import type { Route } from "./+types/icon";

export function loader({ request }: Route.LoaderArgs) {
  return { origin: siteOrigin(request) };
}

export function meta({ loaderData }: Route.MetaArgs) {
  return [
    { title: "App icon · ShareList" },
    { name: "robots", content: "noindex" },
    { property: "og:title", content: "Choose your ShareList icon" },
    { property: "og:description", content: "Pick a handshake and a background for this browser." },
    ...siteShareImage(loaderData?.origin ?? "https://sharelist.app"),
  ];
}

export default function IconPage() {
  return <div className="wrap max-w-2xl py-8"><AppIconPicker standalone /></div>;
}
