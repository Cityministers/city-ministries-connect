/** What the account page says under one of the member's own shots. */
export function shotState(shot: { state: string; place: string }): string {
  if (shot.state === "approved") return shot.place ? `Showing · ${shot.place}` : "Showing";
  if (shot.state === "pending") return "Waiting for approval";
  return "Taken down after review";
}

/** What the account page says under one of the member's own free items. */
export function freeState(item: { state: string; church: { id: string; name: string } | null }): string {
  if (item.state === "pending")
    return item.church ? `Waiting for ${item.church.name}'s approval` : "Waiting for approval";
  return item.church ? `On ${item.church.name}'s Free board` : "On the community Free board";
}
