import { browserSupportsWebAuthn, platformAuthenticatorIsAvailable } from "@simplewebauthn/browser";
import { browserKind } from "@/components/install";

// Face ID, Touch ID, empreinte ou code de l'appareil : iPhone et iPad à partir
// d'iOS 16, Android 9 et plus avec un navigateur à jour, ordinateurs récents.
// Certaines versions d'iOS (26.2) répondent « indisponible » à tort dans les
// navigateurs autres que Safari : sur iPhone, on propose quand même le bouton,
// et l'essai lui-même tranche. Les navigateurs intégrés (WhatsApp, Facebook)
// ne savent pas le faire : rien n'est proposé.
export async function faceAvailable() {
  if (!browserSupportsWebAuthn()) return false;
  const kind = browserKind(navigator.userAgent, navigator.maxTouchPoints);
  if (kind === "integre-ios" || kind === "integre-android") return false;
  if (await platformAuthenticatorIsAvailable().catch(() => false)) return true;
  return kind === "ios-safari" || kind === "ios-autre";
}
