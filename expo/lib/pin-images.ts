// The iPhone map can only draw a custom pin from an image, so every icon the website uses has one here,
// plus a filled "-chosen" version for the pin the person tapped. Drawn from the website's own icons.
import type { Pin } from "@/components/CityMap.shared";

const images: Record<string, number> = {
  "churches-cathedral": require("../assets/pins/churches-cathedral.png"),
  "churches-cathedral-chosen": require("../assets/pins/churches-cathedral-chosen.png"),
  "churches-chapel": require("../assets/pins/churches-chapel.png"),
  "churches-chapel-chosen": require("../assets/pins/churches-chapel-chosen.png"),
  "churches-cross": require("../assets/pins/churches-cross.png"),
  "churches-cross-chosen": require("../assets/pins/churches-cross-chosen.png"),
  "churches-dome": require("../assets/pins/churches-dome.png"),
  "churches-dome-chosen": require("../assets/pins/churches-dome-chosen.png"),
  "churches-hall": require("../assets/pins/churches-hall.png"),
  "churches-hall-chosen": require("../assets/pins/churches-hall-chosen.png"),
  "churches-orthodox": require("../assets/pins/churches-orthodox.png"),
  "churches-orthodox-chosen": require("../assets/pins/churches-orthodox-chosen.png"),
  "ministries-a-local-ride": require("../assets/pins/ministries-a-local-ride.png"),
  "ministries-a-local-ride-chosen": require("../assets/pins/ministries-a-local-ride-chosen.png"),
  "ministries-artistic-abilities": require("../assets/pins/ministries-artistic-abilities.png"),
  "ministries-artistic-abilities-chosen": require("../assets/pins/ministries-artistic-abilities-chosen.png"),
  "ministries-babysit": require("../assets/pins/ministries-babysit.png"),
  "ministries-babysit-chosen": require("../assets/pins/ministries-babysit-chosen.png"),
  "ministries-blind-date": require("../assets/pins/ministries-blind-date.png"),
  "ministries-blind-date-chosen": require("../assets/pins/ministries-blind-date-chosen.png"),
  "ministries-buy-or-give-food": require("../assets/pins/ministries-buy-or-give-food.png"),
  "ministries-buy-or-give-food-chosen": require("../assets/pins/ministries-buy-or-give-food-chosen.png"),
  "ministries-clean-or-organize": require("../assets/pins/ministries-clean-or-organize.png"),
  "ministries-clean-or-organize-chosen": require("../assets/pins/ministries-clean-or-organize-chosen.png"),
  "ministries-coffee-chat": require("../assets/pins/ministries-coffee-chat.png"),
  "ministries-coffee-chat-chosen": require("../assets/pins/ministries-coffee-chat-chosen.png"),
  "ministries-community-service": require("../assets/pins/ministries-community-service.png"),
  "ministries-community-service-chosen": require("../assets/pins/ministries-community-service-chosen.png"),
  "ministries-custom": require("../assets/pins/ministries-custom.png"),
  "ministries-custom-chosen": require("../assets/pins/ministries-custom-chosen.png"),
  "ministries-dine-in-dinner-host": require("../assets/pins/ministries-dine-in-dinner-host.png"),
  "ministries-dine-in-dinner-host-chosen": require("../assets/pins/ministries-dine-in-dinner-host-chosen.png"),
  "ministries-dine-out-in-public": require("../assets/pins/ministries-dine-out-in-public.png"),
  "ministries-dine-out-in-public-chosen": require("../assets/pins/ministries-dine-out-in-public-chosen.png"),
  "ministries-feed-chickens": require("../assets/pins/ministries-feed-chickens.png"),
  "ministries-feed-chickens-chosen": require("../assets/pins/ministries-feed-chickens-chosen.png"),
  "ministries-fishing-or-camping": require("../assets/pins/ministries-fishing-or-camping.png"),
  "ministries-fishing-or-camping-chosen": require("../assets/pins/ministries-fishing-or-camping-chosen.png"),
  "ministries-free-clothes": require("../assets/pins/ministries-free-clothes.png"),
  "ministries-free-clothes-chosen": require("../assets/pins/ministries-free-clothes-chosen.png"),
  "ministries-free-haircuts": require("../assets/pins/ministries-free-haircuts.png"),
  "ministries-free-haircuts-chosen": require("../assets/pins/ministries-free-haircuts-chosen.png"),
  "ministries-game-nite-or-play-date": require("../assets/pins/ministries-game-nite-or-play-date.png"),
  "ministries-game-nite-or-play-date-chosen": require("../assets/pins/ministries-game-nite-or-play-date-chosen.png"),
  "ministries-help-injured-or-handicap": require("../assets/pins/ministries-help-injured-or-handicap.png"),
  "ministries-help-injured-or-handicap-chosen": require("../assets/pins/ministries-help-injured-or-handicap-chosen.png"),
  "ministries-help-move-or-labor": require("../assets/pins/ministries-help-move-or-labor.png"),
  "ministries-help-move-or-labor-chosen": require("../assets/pins/ministries-help-move-or-labor-chosen.png"),
  "ministries-help-with-handyman-services": require("../assets/pins/ministries-help-with-handyman-services.png"),
  "ministries-help-with-handyman-services-chosen": require("../assets/pins/ministries-help-with-handyman-services-chosen.png"),
  "ministries-host-homeless-or-rehab-person": require("../assets/pins/ministries-host-homeless-or-rehab-person.png"),
  "ministries-host-homeless-or-rehab-person-chosen": require("../assets/pins/ministries-host-homeless-or-rehab-person-chosen.png"),
  "ministries-host-prayer-praise-event": require("../assets/pins/ministries-host-prayer-praise-event.png"),
  "ministries-host-prayer-praise-event-chosen": require("../assets/pins/ministries-host-prayer-praise-event-chosen.png"),
  "ministries-host-small-group-meeting": require("../assets/pins/ministries-host-small-group-meeting.png"),
  "ministries-host-small-group-meeting-chosen": require("../assets/pins/ministries-host-small-group-meeting-chosen.png"),
  "ministries-intellectual-talks": require("../assets/pins/ministries-intellectual-talks.png"),
  "ministries-intellectual-talks-chosen": require("../assets/pins/ministries-intellectual-talks-chosen.png"),
  "ministries-lend-a-book": require("../assets/pins/ministries-lend-a-book.png"),
  "ministries-lend-a-book-chosen": require("../assets/pins/ministries-lend-a-book-chosen.png"),
  "ministries-open-to-requests": require("../assets/pins/ministries-open-to-requests.png"),
  "ministries-open-to-requests-chosen": require("../assets/pins/ministries-open-to-requests-chosen.png"),
  "ministries-pray-with-or-for-someone": require("../assets/pins/ministries-pray-with-or-for-someone.png"),
  "ministries-pray-with-or-for-someone-chosen": require("../assets/pins/ministries-pray-with-or-for-someone-chosen.png"),
  "ministries-reach-out-to-hurting": require("../assets/pins/ministries-reach-out-to-hurting.png"),
  "ministries-reach-out-to-hurting-chosen": require("../assets/pins/ministries-reach-out-to-hurting-chosen.png"),
  "ministries-romantic-double-date": require("../assets/pins/ministries-romantic-double-date.png"),
  "ministries-romantic-double-date-chosen": require("../assets/pins/ministries-romantic-double-date-chosen.png"),
  "ministries-volunteer-at-church": require("../assets/pins/ministries-volunteer-at-church.png"),
  "ministries-volunteer-at-church-chosen": require("../assets/pins/ministries-volunteer-at-church-chosen.png"),
  "ministries-walk-your-dog": require("../assets/pins/ministries-walk-your-dog.png"),
  "ministries-walk-your-dog-chosen": require("../assets/pins/ministries-walk-your-dog-chosen.png"),
  "ministries-write-an-inmate": require("../assets/pins/ministries-write-an-inmate.png"),
  "ministries-write-an-inmate-chosen": require("../assets/pins/ministries-write-an-inmate-chosen.png"),
  "needs": require("../assets/pins/needs.png"),
  "needs-chosen": require("../assets/pins/needs-chosen.png"),
  "prayers": require("../assets/pins/prayers.png"),
  "prayers-chosen": require("../assets/pins/prayers-chosen.png"),
};

/** The image name for a pin: its own ministry or church icon when it has one, otherwise its kind's. */
export function pinImageName(pin: Pin, chosen: boolean): string {
  const own = pin.iconId ? `${pin.kind}-${pin.iconId}` : "";
  const base =
    pin.kind === "needs" || pin.kind === "prayers"
      ? pin.kind
      : own in images
        ? own
        : pin.kind === "churches"
          ? "churches-chapel"
          : "ministries-custom";
  return chosen ? `${base}-chosen` : base;
}

export function pinImageSource(name: string): number | undefined {
  return images[name];
}
